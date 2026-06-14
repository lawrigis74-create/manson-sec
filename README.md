# Web-Based Security Management System for Manson Security Company

* **Course:** SCO 444: PROJECT
* **Student Name:** Gisore Lawring
* **Reg No:** E136/0633/2022
* **Supervisor:** Dr. Eric Araka
* **Date:** 4th June 2026

## 1. Project Description
A web-based application built with **React + Vite** for the frontend and **Node.js + Express** for the backend. It utilizes **MySQL** for the database and **JWT** for secure user authentication.

### Key Features:
* **Authentication:** User registration & login with JWT authentication for guards and admins.
* **Management (CRUD):** Full CRUD operations for managing security guards, shifts, and duty schedules.
* **Incident Reporting:** System for guards to log and report events in real-time while on duty.
* **Admin Dashboard:** Centralized dashboard to assign tasks, view reports, and manage users.
* **Role-Based Access Control (RBAC):** Distinct permissions and views for `Admin/Director`, `Supervisor`, `Guard` and `Client` roles.

## 2. Technologies & Libraries Used
* **Frontend:** React, JSX, Vite, Axios, React Router
* **Backend:** Node.js, Express.js, JWT, bcrypt, cors, dotenv, mysql2
* **Database:** MySQL
* **Tools:** Visual Studio Code

## 3. Folder Structure
```text
MANSON SEC/
├── manson-frontend/   --> React + Vite app
├── manson-backend/    --> Node.js + Express API  
├── Mysql/             --> database.sql dump
├── README.md          --> Project Markdown documentation
└── SETUP.txt          --> Plain-text installation guide