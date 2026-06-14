import React from 'react';
//import css from 'cards';
const zonesData = [
  {
    zone: "Central",
    area: "Starehe, Kamukunji, Mathare, Makadara",
    county: "Nairobi",
    regions: ""
  },
  {
    zone: "West/North-West",
    area: "Westlands, Dagoretti North, Dagoretti South, Kibra",
    county: "Nairobi",
    regions: ""
  },
  {
    zone: "South/South-East",
    area: "Lang'ata, Embakasi North, Embakasi South, Embakasi Central, Embakasi East, Embakasi West",
    county: "Nairobi",
    regions: ""
  },
  {
    zone: "North/North-East",
    area: "Kasarani, Ruaraka, Roysambu, Njiru",
    county: "Nairobi",
    regions: ""
  },
  {
    zone: "High-End/Upper-Middle",
    area: "Kilimani, Lavington, Ridgeways, Karen, Buruburu, Kileleshwa, Parklands",
    county: "Nairobi",
    regions: ""
  },
  {
    zone: "Middle/Lower-Middle",
    area: "Nairobi West, South B, South C, Ngong Road, Golf Course, Lang'ata Estates",
    county: "Nairobi",
    regions: ""
  },
  {
    zone: "Commercial Centers",
    area: "CBD, Upper Hill, Westlands",
    county: "Nairobi",
    regions: ""
  },
  {
    zone: "Industrial Zones",
    area: "Main Industrial Area, Dandora Industrial Zone, Kariobangi Light Industrial, Mathare North",
    county: "Nairobi",
    regions: ""
  },
  {
    zone: "High-Density Residential",
    area: "Buru Buru, Umoja, Kayole, Dandora, Mathare, Kibera",
    county: "Nairobi",
    regions: ""
  },
  // Satellite Counties
  {
    zone: "Satellite South",
    area: "Ongata Rongai, Kiserian, Ngong, Kitengela, Isinya",
    county: "KAJIADO",
    regions: ""
  },
  {
    zone: "Satellite East/South-East",
    area: "Syokimau, Mlolongo, Athi River, Mavoko areas",
    county: "MACHAKOS",
    regions: ""
  },
  {
    zone: "Satellite North/North-East",
    area: "Ruiru, Thika, Juja, Kikuyu, Limuru, Kiambu Town, Githunguri, Karuri",
    county: "KIAMBU",
    regions: ""
  }
];

const Zone = () => {
  return (
    <div className="zone-table-container">
      <h2>Nairobi Metropolitan Zones</h2>
      
      <table className="zone-table">
        <thead>
          <tr>
            <th>Zone</th>
            <th>Area</th>
            <th>COUNTY</th>
            <th>REGIONS</th>
          </tr>
        </thead>
        <tbody>
          {zonesData.map((item, index) => (
            <tr key={index}>
              <td>{item.zone}</td>
              <td>{item.area}</td>
              <td className="county-cell">{item.county}</td>
              <td>{item.regions}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Zone;