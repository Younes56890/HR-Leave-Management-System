import React, { useState } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
 // ← on stylisera les dates approuvées ici

const LeaveCalendar = ({ approvedDates = [] }) => {
  const [value, setValue] = useState(new Date());

  // Convertit les dates approuvées en chaînes ISO simplifiées
  const formattedDates = approvedDates.map(date =>
    new Date(date).toDateString()
  );

  const tileClassName = ({ date, view }) => {
    if (view === 'month') {
      const dateStr = date.toDateString();
      if (formattedDates.includes(dateStr)) {
        return 'highlight'; // une classe custom CSS
      }
    }
    return null;
  };

  return (
    <div className="p-4 bg-white rounded-lg shadow-md">
      <h2 className="text-lg font-semibold mb-2 text-gray-700">📆 Congés approuvés</h2>
      <Calendar
        onChange={setValue}
        value={value}
        tileClassName={tileClassName}
      />
    </div>
  );
};

export default LeaveCalendar;
