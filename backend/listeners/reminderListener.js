const appointmentEvents = require('../events/appointmentEvents');

function stamp() { return new Date().toISOString(); }
function registerReminderListener() {
  appointmentEvents.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
    console.log(`[${stamp()}] [REMINDER] start ${appointmentNo} with ${doctorName} on ${date} at ${timeSlot}`);
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      console.log(`[${stamp()}] [REMINDER] done ${appointmentNo}`);
    } catch (error) {
      console.error(`[${stamp()}] [REMINDER] failed ${appointmentNo}: ${error.message}`);
    }
  });
}

module.exports = registerReminderListener;
