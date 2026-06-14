const express = require('express');
const router = express.Router();
const db = require('../config/db');

// ====================== SUMMARY / OVERVIEW ======================
router.get('/summary', async (req, res) => {
    try {
        const queries = [
            db.query("SELECT COUNT(*) as totalStaff FROM users WHERE is_active = 1"),
            db.query(`SELECT COUNT(*) as todayAttendance FROM attendance WHERE date = CURDATE() AND status = 'present'`),
            db.query("SELECT COUNT(*) as pendingAdvances FROM advances WHERE status = 'pending'"),
            db.query("SELECT COUNT(*) as openIncidents FROM incidents WHERE status IN ('open', 'pending')"),
            db.query(`SELECT COUNT(*) as patrolsToday FROM patrol_reports WHERE DATE(created_at) = CURDATE()`),
            db.query(`SELECT COUNT(*) as visitorsToday FROM visitor_badges WHERE DATE(issued_at) = CURDATE()`),
            db.query(`SELECT COUNT(*) as activeApplications FROM guard_applications WHERE DATE(created_at) = CURDATE()`),
            db.query(`SELECT COUNT(*) as openTickets FROM support_tickets WHERE status IN ('pending', 'in_progress')`),
        ];

        const results = await Promise.all(queries);

        res.json({
            success: true,
            data: {
                totalStaff:         parseInt(results[0][0][0].totalStaff)         || 0,
                todayAttendance:    parseInt(results[1][0][0].todayAttendance)    || 0,
                pendingAdvances:    parseInt(results[2][0][0].pendingAdvances)    || 0,
                openIncidents:      parseInt(results[3][0][0].openIncidents)      || 0,
                patrolsToday:       parseInt(results[4][0][0].patrolsToday)       || 0,
                visitorsToday:      parseInt(results[5][0][0].visitorsToday)      || 0,
                activeApplications: parseInt(results[6][0][0].activeApplications) || 0,
                openTickets:        parseInt(results[7][0][0].openTickets)        || 0,
            },
        });
    } catch (error) {
        console.error('Summary Report Error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch dashboard summary', error: error.message });
    }
});

// ====================== GET ALL REPORTS ======================
router.get('/all', async (req, res) => {
    try {
        const query = `
            SELECT obr.id, 'OB Report' as reportType, LEFT(obr.description, 50) as title,
                   DATE(obr.created_at) as date, obr.created_at, obr.site_id as site_name,
                   CONCAT(u1.first_name, ' ', u1.surname) as generatedBy, obr.status
            FROM ob_reports obr LEFT JOIN users u1 ON obr.staff_id = u1.staff_id

            UNION ALL

            SELECT pr.id, 'Patrol Report' as reportType, IFNULL(pr.notes, 'Patrol Entry') as title,
                   DATE(pr.created_at) as date, pr.created_at, 'N/A' as site_name,
                   CONCAT(u2.first_name, ' ', u2.surname) as generatedBy, pr.status
            FROM patrol_reports pr LEFT JOIN users u2 ON pr.user_id = u2.staff_id

            UNION ALL

            SELECT inc.id, 'Incident Report' as reportType, inc.title as title,
                   DATE(inc.incident_date) as date, inc.created_at, inc.location as site_name,
                   CONCAT(u3.first_name, ' ', u3.surname) as generatedBy, inc.status
            FROM incidents inc LEFT JOIN users u3 ON inc.staff_id = u3.staff_id

            UNION ALL

            SELECT staffID as id, 'Staff Advance' as reportType, CONCAT('Advance - ', adv.amount) as title,
                   applicationDate as date, approvedBy, NULL as site_name,
                   submittedBy as generatedBy, adv.status
            FROM advances adv

            ORDER BY created_at DESC LIMIT 500
        `;
        const [reports] = await db.query(query);
        res.json({ success: true, count: reports.length, reports });
    } catch (error) {
        console.error('Error fetching all reports:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch reports', details: error.message });
    }
});

// ====================== GUARDS (for My Guards tab) ======================
router.get('/guards', async (req, res) => {
    let { status, search, shiftType } = req.query;

    try {
        const query = `
            SELECT
                u.staff_id,
                CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) AS full_name,
                u.phone,
                u.role,
                u.shift_type  AS shift,
                u.zone,
                CASE
                    WHEN u.is_active = 1 AND LOWER(u.status) = 'approved' THEN 'Active'
                    WHEN u.is_active = 1 THEN 'Active'
                    ELSE 'Inactive'
                END           AS status
            FROM users u
            WHERE
                (LOWER(u.role) = 'guard' OR u.role_id = 65)
                AND (? IS NULL OR ? = '' OR ? = 'all'
                     OR (? = 'Active'   AND u.is_active = 1)
                     OR (? = 'Inactive' AND u.is_active = 0))
                AND (? IS NULL OR ? = '' OR ? = 'all'
                     OR LOWER(u.shift_type) = LOWER(?))
                AND (? IS NULL OR ? = ''
                     OR CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) LIKE CONCAT('%', ?, '%')
                     OR u.staff_id LIKE CONCAT('%', ?, '%')
                     OR u.phone    LIKE CONCAT('%', ?, '%'))
            ORDER BY u.first_name ASC
        `;

        const params = [
            status, status, status, status, status,
            shiftType, shiftType, shiftType, shiftType,
            search, search, search, search, search,
        ];

        const [rows] = await db.query(query, params);

        res.json({
            success: true,
            reportType: 'guards',
            data: rows,
        });
    } catch (error) {
        console.error('Guards Report Error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch guards', details: error.message });
    }
});

// ====================== INCIDENTS ======================
router.get('/incidents', async (req, res) => {
    let { startDate, endDate, status, search } = req.query;

    const defaultStartDate = '2024-04-01';
    const today = new Date().toISOString().split('T')[0];
    if (!startDate) startDate = defaultStartDate;
    if (!endDate)   endDate   = today;

    try {
        const query = `
            SELECT
                id,
                staff_id,
                title,
                description,
                incident_type,
                location,
                incident_date,
                reported_by,
                status,
                severity,
                images,
                created_at,
                updated_at
            FROM incidents
            WHERE
                DATE(incident_date) >= ?
                AND DATE(incident_date) <= ?
                AND (? IS NULL OR ? = '' OR LOWER(status) = LOWER(?))
                AND (
                    ? IS NULL OR ? = ''
                    OR description   LIKE CONCAT('%', ?, '%')
                    OR title         LIKE CONCAT('%', ?, '%')
                    OR location      LIKE CONCAT('%', ?, '%')
                    OR incident_type LIKE CONCAT('%', ?, '%')
                )
            ORDER BY incident_date DESC
        `;

        const params = [
            startDate,
            endDate,
            status, status, status,
            search, search, search, search, search, search,
        ];

        const [rows] = await db.query(query, params);

        res.json({
            success:    true,
            reportType: 'incidents',
            data:       rows,
        });
    } catch (error) {
        console.error('Incidents Report Error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch incidents', details: error.message });
    }
});

// ====================== ATTENDANCE ======================
router.get('/attendance', async (req, res) => {
    let { startDate, endDate, status, search } = req.query;

    const defaultStartDate = '2024-04-01';
    const today = new Date().toISOString().split('T')[0];
    if (!startDate) startDate = defaultStartDate;
    if (!endDate)   endDate   = today;

    try {
        const query = `
            SELECT
                staff_id,
                date,
                status,
                check_in,
                check_out,
                notes,
                created_at,
                updated_at
            FROM attendance
            WHERE
                date >= ?
                AND date <= ?
                AND (? IS NULL OR ? = '' OR LOWER(status) = LOWER(?))
                AND (? IS NULL OR ? = '' OR staff_id LIKE CONCAT('%', ?, '%'))
            ORDER BY date DESC
        `;

        const params = [
            startDate,
            endDate,
            status, status, status,
            search, search, search,
        ];

        const [rows] = await db.query(query, params);

        res.json({
            success:    true,
            reportType: 'attendance',
            data:       rows,
        });
    } catch (error) {
        console.error('Attendance Report Error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch attendance', details: error.message });
    }
});

// ====================== VISITORS ======================
router.get('/visitors', async (req, res) => {
    let { startDate, endDate, status, search, hostOffice } = req.query;

    const defaultStartDate = '2024-04-01';
    const today = new Date().toISOString().split('T')[0];
    if (!startDate) startDate = defaultStartDate;
    if (!endDate)   endDate   = today;

    try {
const query = `
    SELECT
        id,
        badge_id,
        visitor_name,
        visitor_id,
        purpose,
        host,
        host_office,
        expiry_hours,
        issued_at,
        expires_at,
        issued_by,
        status,
        created_at
    FROM visitor_badges
    WHERE
        DATE(issued_at) >= ?
        AND DATE(issued_at) <= ?
        AND (? IS NULL OR ? = '' OR LOWER(status) = LOWER(?))
        AND (
            ? IS NULL OR ? = ''
            OR LOWER(host_office) = LOWER(?)
            OR LOWER(host) = LOWER(?)
        )
        AND (
            ? IS NULL OR ? = ''
            OR visitor_name LIKE CONCAT('%', ?, '%')
            OR purpose LIKE CONCAT('%', ?, '%')
            OR host_office LIKE CONCAT('%', ?, '%')
            OR host LIKE CONCAT('%', ?, '%')
        )
    ORDER BY issued_at DESC
`;

        const params = [
            startDate,
            endDate,
            status, status, status,
            hostOffice, hostOffice, hostOffice, hostOffice,
            search, search, search, search, search, search,
        ];

        const [rows] = await db.query(query, params);

        res.json({
            success:    true,
            reportType: 'visitors',
            data:       rows,
        });
    } catch (error) {
        console.error('Visitors Report Error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch visitors', details: error.message });
    }
});

// ====================== ADVANCES ======================
router.get('/advances', async (req, res) => {
    let { startDate, endDate, status, search, paymentMethod, bankName } = req.query;

    const defaultStartDate = '2024-04-01';
    const today = new Date().toISOString().split('T')[0];
    if (!startDate) startDate = defaultStartDate;
    if (!endDate)   endDate   = today;

    try {
const query = `
    SELECT
        staffID,
        staff_id,
        submittedBy,
        amount,
        paymentMethod,
        phone,
        bankName,
        accountNumber,
        advance_month,
        advance_year,
        status,
        applicationDate,
        submittedAt,
        approvedBy
    FROM advances
    WHERE
        (
            (applicationDate IS NOT NULL AND DATE(applicationDate) >= ?)
            OR (applicationDate IS NULL AND DATE(submittedAt) >= ?)
        )
        AND (
            (applicationDate IS NOT NULL AND DATE(applicationDate) <= ?)
            OR (applicationDate IS NULL AND DATE(submittedAt) <= ?)
        )
        AND (? IS NULL OR ? = '' OR LOWER(status) = LOWER(?))
        AND (? IS NULL OR ? = '' OR LOWER(paymentMethod) = LOWER(?))
        AND (? IS NULL OR ? = '' OR LOWER(bankName) = LOWER(?))
        AND (
            ? IS NULL OR ? = ''
            OR staffID LIKE CONCAT('%', ?, '%')
            OR staff_id LIKE CONCAT('%', ?, '%')
            OR submittedBy LIKE CONCAT('%', ?, '%')
            OR phone LIKE CONCAT('%', ?, '%')
            OR bankName LIKE CONCAT('%', ?, '%')
            OR accountNumber LIKE CONCAT('%', ?, '%')
        )
    ORDER BY COALESCE(applicationDate, submittedAt) DESC
`;
        const params = [
            startDate, startDate,
            endDate,   endDate,
            status,        status,        status,
            paymentMethod, paymentMethod, paymentMethod,
            bankName,      bankName,      bankName,
            search, search,
            search, search, search, search, search, search, search,
        ];

        const [rows] = await db.query(query, params);

        res.json({
            success:    true,
            reportType: 'advances',
            data:       rows,
        });
    } catch (error) {
        console.error('Advances Report Error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch advances', details: error.message });
    }
});

// ====================== OB / PATROL REPORTS ======================
router.get('/ob/reports', async (req, res) => {
    let { startDate, endDate, search } = req.query;

    const defaultStartDate = '2024-04-01';
    const today = new Date().toISOString().split('T')[0];
    if (!startDate) startDate = defaultStartDate;
    if (!endDate)   endDate   = today;

    try {
        const query = `
            SELECT
                obr.id,
                obr.staff_id,
                CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) AS staffName,
                obr.site_id                                         AS location,
                obr.shift_type,
                obr.description,
                obr.report_time,
                obr.is_late,
                obr.status,
                obr.report_time                                     AS createdAt
            FROM ob_reports obr
            LEFT JOIN users u ON obr.staff_id = u.staff_id
            WHERE
                DATE(obr.report_time) >= ?
                AND DATE(obr.report_time) <= ?
                AND (
                    ? IS NULL OR ? = ''
                    OR obr.description LIKE CONCAT('%', ?, '%')
                    OR obr.site_id     LIKE CONCAT('%', ?, '%')
                    OR obr.staff_id    LIKE CONCAT('%', ?, '%')
                    OR CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) LIKE CONCAT('%', ?, '%')
                )
            ORDER BY obr.report_time DESC
        `;

        const params = [
            startDate,
            endDate,
            search, search, search, search, search, search, search,
        ];

        const [rows] = await db.query(query, params);

        res.json({
            success:    true,
            reportType: 'ob-reports',
            data:       rows,
        });
    } catch (error) {
        console.error('OB Reports Error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch OB reports', details: error.message });
    }
});

// ====================== GUARD APPLICATIONS ======================
router.get('/applications', async (req, res) => {
    let { startDate, endDate, status, search } = req.query;

    const defaultStartDate = '2024-04-01';
    const today = new Date().toISOString().split('T')[0];
    if (!startDate) startDate = defaultStartDate;
    if (!endDate)   endDate   = today;

    try {
        const query = `
            SELECT
                id            AS applicantId,
                CONCAT(first_name, ' ', last_name) AS fullName,
                id_number,
                email,
                phone_number  AS phone,
                assigned_shift,
                guard_quantity,
                total_amount,
                location_area,
                location_type,
                other_description,
                commencement_date,
                status,
                rejection_reason,
                reviewed_by,
                reviewed_at,
                created_at
            FROM guard_applications
            WHERE
                DATE(created_at) >= ?
                AND DATE(created_at) <= ?
                AND (? IS NULL OR ? = '' OR LOWER(status) = LOWER(?))
                AND (
                    ? IS NULL OR ? = ''
                    OR id_number LIKE CONCAT('%', ?, '%')
                    OR CONCAT(first_name, ' ', last_name) LIKE CONCAT('%', ?, '%')
                    OR phone_number LIKE CONCAT('%', ?, '%')
                )
            ORDER BY created_at DESC
        `;

        const params = [
            startDate,
            endDate,
            status, status, status,
            search, search, search, search, search,
        ];

        const [rows] = await db.query(query, params);

        res.json({
            success:    true,
            reportType: 'applications',
            data:       rows,
        });
    } catch (error) {
        console.error('Guard Applications Report Error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch guard applications', details: error.message });
    }
});

// ====================== CLIENTS ======================
router.get('/clients', async (req, res) => {
    let { startDate, endDate, status, search } = req.query;

    const defaultStartDate = '2024-04-01';
    const today = new Date().toISOString().split('T')[0];
    if (!startDate) startDate = defaultStartDate;
    if (!endDate)   endDate   = today;

    try {
        const query = `
            SELECT
                client_id,
                site_id,
                company_name,
                contact_name,
                phone,
                primary_phone,
                email,
                address,
                property_location,
                base_amount,
                total_amount,
                status,
                created_at,
                updated_at
            FROM clients
            WHERE
                DATE(created_at) >= ?
                AND DATE(created_at) <= ?
                AND (? IS NULL OR ? = '' OR LOWER(status) = LOWER(?))
                AND (
                    ? IS NULL OR ? = ''
                    OR company_name LIKE CONCAT('%', ?, '%')
                    OR contact_name LIKE CONCAT('%', ?, '%')
                    OR phone        LIKE CONCAT('%', ?, '%')
                    OR site_id      LIKE CONCAT('%', ?, '%')
                )
            ORDER BY created_at DESC
        `;

        const params = [
            startDate,
            endDate,
            status, status, status,
            search, search, search, search, search, search,
        ];

        const [rows] = await db.query(query, params);

        res.json({
            success:    true,
            reportType: 'clients',
            data:       rows,
        });
    } catch (error) {
        console.error('Clients Report Error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch clients', details: error.message });
    }
});

// ====================== SHIFT ROSTER ======================
router.get('/shift-roster', async (req, res) => {
    let { startDate, endDate, status, search, shiftType } = req.query;

    const defaultStartDate = '2024-04-01';
    const today = new Date().toISOString().split('T')[0];
    if (!startDate) startDate = defaultStartDate;
    if (!endDate)   endDate   = today;

    try {
        const query = `
            SELECT
                s.shift_id,
                s.site_id,
                s.shift_date,
                s.start_time,
                s.end_time,
                s.shift_type,
                s.status,
                s.created_by,
                s.created_at,
                COUNT(sa.id) AS assigned_count
            FROM shifts s
            LEFT JOIN shift_assignments sa ON s.shift_id = sa.shift_id
            WHERE
                DATE(s.shift_date) >= ?
                AND DATE(s.shift_date) <= ?
                AND (? IS NULL OR ? = '' OR LOWER(s.status)     = LOWER(?))
                AND (? IS NULL OR ? = '' OR LOWER(s.shift_type) = LOWER(?))
                AND (
                    ? IS NULL OR ? = ''
                    OR s.shift_id   LIKE CONCAT('%', ?, '%')
                    OR s.site_id    LIKE CONCAT('%', ?, '%')
                    OR s.shift_type LIKE CONCAT('%', ?, '%')
                    OR s.created_by LIKE CONCAT('%', ?, '%')
                    OR s.status     LIKE CONCAT('%', ?, '%')
                )
            GROUP BY
                s.shift_id, s.site_id, s.shift_date, s.start_time,
                s.end_time, s.shift_type, s.status, s.created_by, s.created_at
            ORDER BY s.shift_date DESC, s.created_at DESC
        `;

        const params = [
            startDate,
            endDate,
            status,    status,    status,
            shiftType, shiftType, shiftType,
            search, search,
            search, search, search, search, search,
        ];

        const [rows] = await db.query(query, params);

        res.json({
            success:    true,
            reportType: 'shift-roster',
            data:       rows,
        });
    } catch (error) {
        console.error('Shift Roster Report Error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch shift roster', details: error.message });
    }
});

// ====================== ASSIGNMENTS ======================
router.get('/assignments', async (req, res) => {
    let { startDate, endDate, status, search, county, shiftType } = req.query;

    const defaultStartDate = '2024-04-01';
    const today = new Date().toISOString().split('T')[0];
    if (!startDate) startDate = defaultStartDate;
    if (!endDate)   endDate   = today;

    try {
        const query = `
            SELECT
                a.id,
                a.staff_id,
                CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) AS staff_name,
                u.role                                              AS staff_role,
                a.zone,
                a.county,
                a.shift_type,
                a.contract_start,
                a.contract_end,
                a.status,
                a.assigned_by,
                a.notes,
                a.assigned_at,
                a.created_at,
                a.updated_at
            FROM assignments a
            LEFT JOIN users u ON a.staff_id = u.staff_id
            WHERE
                DATE(COALESCE(a.contract_start, a.created_at)) >= ?
                AND DATE(COALESCE(a.contract_start, a.created_at)) <= ?
                AND (? IS NULL OR ? = '' OR LOWER(a.status)     = LOWER(?))
                AND (? IS NULL OR ? = '' OR LOWER(a.county)     = LOWER(?))
                AND (? IS NULL OR ? = '' OR LOWER(a.shift_type) = LOWER(?))
                AND (
                    ? IS NULL OR ? = ''
                    OR a.staff_id LIKE CONCAT('%', ?, '%')
                    OR CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) LIKE CONCAT('%', ?, '%')
                    OR a.zone        LIKE CONCAT('%', ?, '%')
                    OR a.county      LIKE CONCAT('%', ?, '%')
                    OR a.shift_type  LIKE CONCAT('%', ?, '%')
                    OR a.assigned_by LIKE CONCAT('%', ?, '%')
                    OR a.notes       LIKE CONCAT('%', ?, '%')
                )
            ORDER BY a.id DESC
        `;

        const params = [
            startDate,
            endDate,
            status,    status,    status,
            county,    county,    county,
            shiftType, shiftType, shiftType,
            search, search,
            search, search, search, search, search, search, search,
        ];

        const [rows] = await db.query(query, params);

        res.json({
            success:    true,
            reportType: 'assignments',
            data:       rows,
        });
    } catch (error) {
        console.error('Assignments Report Error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch assignments', details: error.message });
    }
});

// ====================== LEAVES ======================
router.get('/leaves', async (req, res) => {
    let { startDate, endDate, status, search, leaveType } = req.query;

    const defaultStartDate = '2024-04-01';
    const today = new Date().toISOString().split('T')[0];
    if (!startDate) startDate = defaultStartDate;
    if (!endDate)   endDate   = today;

    try {
        const query = `
            SELECT
                l.id,
                l.staff_id,
                CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) AS staff_name,
                u.role                                              AS staff_role,
                l.leave_type,
                l.start_date,
                l.end_date,
                l.status,
                l.reason,
                l.created_at,
                l.updated_at
            FROM leaves l
            LEFT JOIN users u ON l.staff_id = u.staff_id
            WHERE
                DATE(l.start_date) >= ?
                AND DATE(l.start_date) <= ?
                AND (? IS NULL OR ? = '' OR LOWER(l.status)     = LOWER(?))
                AND (? IS NULL OR ? = '' OR LOWER(l.leave_type) = LOWER(?))
                AND (
                    ? IS NULL OR ? = ''
                    OR l.staff_id   LIKE CONCAT('%', ?, '%')
                    OR CONCAT(u.first_name, ' ', COALESCE(u.surname, '')) LIKE CONCAT('%', ?, '%')
                    OR l.leave_type LIKE CONCAT('%', ?, '%')
                    OR l.reason     LIKE CONCAT('%', ?, '%')
                )
            ORDER BY l.id DESC
        `;

        const params = [
            startDate,
            endDate,
            status,    status,    status,
            leaveType, leaveType, leaveType,
            search, search,
            search, search, search, search,
        ];

        const [rows] = await db.query(query, params);

        res.json({
            success:    true,
            reportType: 'leaves',
            data:       rows,
        });
    } catch (error) {
        console.error('Leaves Report Error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch leave records', details: error.message });
    }
});

module.exports = router;