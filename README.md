# Emergency Response Tracker

A responsive web application for managing emergency response incidents. Equipped with features for tracking incidents, managing resources, and generating reports.

## Features

✅ Real-time incident tracking  
📋 Customizable incident forms  
📊 Incident history and reporting  
📤 Export to CSV  
🌓 Light/Dark mode  
📱 Mobile-responsive design  
💾 Browser-based data persistence

## Technologies Used

- HTML5, CSS3, JavaScript (ES6+)
- LocalStorage for data persistence
- CSS Variables for theming
- Responsive design with media queries
- No external dependencies

## Getting Started

1. Clone the repository
2. Copy `incidents.example.json` to `incidents.json`
3. Open `index.html` in a modern web browser
4. Start managing your emergency response operations!

## Data Storage

The application uses `incidents.json` to store all incident data. This file is included in `.gitignore` to prevent sensitive data from being committed to version control.

- `incidents.json`: Actual incident data (not version controlled)
- `incidents.example.json`: Example/template file with sample data

To set up a new instance:
1. Copy `incidents.example.json` to `incidents.json`
2. Modify the data in `incidents.json` as needed

## How to Use

### Adding Incidents
- Fill out the form with incident details:
  - Incident Number (auto-generated if left blank)
  - Pickup and Dropoff Locations
  - Resource assignment
  - Incident Type (BLS, ALS, CCT, SCT)
  - Status tracking
  - Optional notes
- Click "Log Incident" to save

### Managing Incidents
- View all incidents in a sortable table
- Update status with full history tracking
- Delete incidents (with confirmation)
- Export data to CSV for reporting

## Project Structure

- index.html      # Complete application (HTML, CSS, and JavaScript)
- README.md           # This file
- incidents.json      # Incident data storage
- incidents.example.json  # Example incident data

## Recent Updates

- Converted to 100% client-side application
- Added Pickup and Dropoff Location fields
- Improved form validation
- Enhanced mobile responsiveness
- Added CSV export functionality
- Status history tracking
- Data persistence with localStorage

## Known Limitations

- Data is stored only in the browser where it was created
- No built-in backup (use CSV export to save your data)
- No multi-user support (single user per browser)

## Future Improvements

- [ ] Add data import from CSV
- [ ] Implement browser-to-browser data sync
- [ ] Add offline support with service workers
- [ ] Enhanced filtering and search capabilities
- [ ] Custom status types

## About

Built for emergency response teams to track incidents and their status. The application is designed to be simple, reliable, and work without any server requirements.

### Key Features
- **No Server Required**: Runs entirely in the browser
- **Zero Configuration**: Just open and use
- **Portable**: Single HTML file is easy to share and deploy
- **Privacy-Focused**: Your data stays in your browser

## License

This project is licensed under the MIT License.

## Note for Employers
This project is open source under the MIT License. I welcome any questions about the implementation or architecture during the interview process. Please feel free to explore the code and reach out with any inquiries.