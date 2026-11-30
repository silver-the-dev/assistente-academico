import { ExamEvent } from '../types/academic';

const calendarTimeZone = 'America/Sao_Paulo';

function calendarTimes(event: ExamEvent) {
  const allDay = !event.time;
  const start = allDay ? new Date(event.date + 'T00:00:00Z') : new Date(event.date + 'T' + event.time + ':00-03:00');
  const duration = allDay ? 1440 : 120;
  const end = !allDay && event.endTime
    ? new Date(event.date + 'T' + event.endTime + ':00-03:00')
    : new Date(start.getTime() + duration * 60_000);
  return { start, end, allDay };
}

function compactDate(date: Date, allDay: boolean) {
  return allDay ? date.toISOString().slice(0, 10).replaceAll('-', '') : date.toISOString().replace(/[-:]|\.\d{3}/g, '');
}

function eventDetails(event: ExamEvent) {
  return [
    'Disciplina: ' + event.subjectName,
    'Tipo: ' + event.type,
    event.weight && 'Peso: ' + event.weight,
    event.description,
  ].filter(Boolean).join('\n');
}

export function createGoogleCalendarUrl(event: ExamEvent): string {
  const { start, end, allDay } = calendarTimes(event);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: '[FSG ADS] ' + event.title,
    dates: compactDate(start, allDay) + '/' + compactDate(end, allDay),
    details: eventDetails(event),
    location: event.location,
    ctz: calendarTimeZone,
  });
  return 'https://calendar.google.com/calendar/render?' + params;
}

function escapeCalendarText(value: string) {
  return value.replaceAll('\\', '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, '\\$&');
}

function foldCalendarLine(line: string) {
  const encoder = new TextEncoder();
  let result = '';
  let byteLength = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (byteLength + size > 75) {
      result += '\r\n ';
      byteLength = 1;
    }
    result += character;
    byteLength += size;
  }
  return result;
}

export function generateIcsContent(events: ExamEvent[]): string {
  const now = compactDate(new Date(), false);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FSG//Agente Academico ADS//PT-BR', 'CALSCALE:GREGORIAN'];

  for (const event of events) {
    const { start, end, allDay } = calendarTimes(event);
    const valueType = allDay ? ';VALUE=DATE' : '';
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + escapeCalendarText('fsg-ads-' + event.id + '@fsg.edu.br'),
      'DTSTAMP:' + now,
      'DTSTART' + valueType + ':' + compactDate(start, allDay),
      'DTEND' + valueType + ':' + compactDate(end, allDay),
      'SUMMARY:' + escapeCalendarText('[FSG ADS] ' + event.title),
      'DESCRIPTION:' + escapeCalendarText(eventDetails(event)),
      'LOCATION:' + escapeCalendarText(event.location),
    );
    for (const days of [1, 7]) {
      lines.push('BEGIN:VALARM', 'TRIGGER:-P' + days + 'D', 'ACTION:DISPLAY',
        'DESCRIPTION:' + escapeCalendarText('Lembrete: ' + event.title), 'END:VALARM');
    }
    lines.push('END:VEVENT');
  }
  return [...lines.map(foldCalendarLine), 'END:VCALENDAR', ''].join('\r\n');
}

export function downloadIcsFile(events: ExamEvent[], filename = 'calendario-academico-fsg.ics'): void {
  const blob = new Blob([generateIcsContent(events)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function generateAppsScriptCode(events: ExamEvent[]): string {
  const payload = events.map((event) => {
    const { start, end, allDay } = calendarTimes(event);
    return {
      title: '[FSG ADS] ' + event.title,
      date: event.date,
      start: start.toISOString(),
      end: end.toISOString(),
      allDay,
      location: event.location,
      description: eventDetails(event),
    };
  });
  return [
    'function criarLembretesFSG() {',
    '  const calendar = CalendarApp.getDefaultCalendar();',
    '  const events = ' + JSON.stringify(payload, null, 2) + ';',
    '  for (const item of events) {',
    '    const start = new Date(item.start);',
    '    const end = new Date(item.end);',
    "    const day = Utilities.parseDate(item.date, calendar.getTimeZone(), 'yyyy-MM-dd');",
    '    const matches = item.allDay ? calendar.getEventsForDay(day) : calendar.getEvents(start, end);',
    '    if (matches.some(event => event.getTitle() === item.title &&',
    '        (item.allDay ? event.isAllDayEvent() : event.getStartTime().getTime() === start.getTime()))) continue;',
    '    const options = { location: item.location, description: item.description };',
    '    const created = item.allDay',
    '      ? calendar.createAllDayEvent(item.title, day, options)',
    '      : calendar.createEvent(item.title, start, end, options);',
    '    created.addPopupReminder(1440);',
    '    created.addPopupReminder(10080);',
    '    created.addEmailReminder(2880);',
    '  }',
    '}',
  ].join('\n');
}
