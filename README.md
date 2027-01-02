# Qurb | قُرب

<p align="center">
  <strong>Qurb</strong> is a modern Arabic Islamic Progressive Web App that brings Quran reading, Quran khatma planning, prayer times, Qibla direction, azkar, hadith, daily worship tracking, and the Islamic calendar into one calm, responsive, RTL-first experience.
</p>

<p align="center">
  <a href="https://qurb-islamic.vercel.app/home"><strong>Live Demo</strong></a>
  ·
  <a href="https://github.com/MahmoudMo99/qurb">GitHub Repository</a>
</p>

---

## Overview

**Qurb | قُرب** is an Arabic-first Islamic web application built with **Angular 22**, designed to support everyday Islamic activities through a focused, accessible, and responsive experience.

Built with standalone components, Angular Signals, RxJS, and lazy-loaded routes, Qurb follows a modern frontend architecture with local data persistence, browser-native capabilities, and Progressive Web App support.

No account or authentication is required.

## Features

| Feature              | Capabilities                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Quran**            | Surah search, Mushaf reading, tafsir, focus mode, reading bookmarks, and offline access.                                                                            |
| **Quran Khatma**     | Personalized Quran completion plans, daily reading portions, page-based and Juz progress tracking, integrated Mushaf reading, rescheduling, and completion history. |
| **Prayer Times**     | Location-based prayer times and upcoming prayer tracking.                                                                                                           |
| **Qibla Finder**     | Location-based Qibla calculation, static and live compass modes, alignment feedback, and offline access using a saved location.                                     |
| **Azkar**            | Searchable categories, repetition counters, and independent morning and evening progress.                                                                           |
| **Hadith**           | Selected Arabic collections, search, and available hadith metadata.                                                                                                 |
| **Daily Wird**       | Daily worship tracking, obligatory prayers, Sunnah Rawatib, and progress management.                                                                                |
| **Islamic Calendar** | Gregorian and Hijri dates, Islamic occasions, and Friday reminders.                                                                                                 |
| **Daily Content**    | Daily Quran verse, hadith, zikr, and quick access to saved reading.                                                                                                 |
| **Favorites**        | Save and organize surahs, ayahs, azkar, and hadiths.                                                                                                                |

## Quran Khatma

Qurb provides a personalized Quran completion experience that helps users establish a consistent reading routine, follow a structured plan, and track their progress toward completing the Quran.

### Flexible Reading Plans

- Preset plans of 7, 15, 30, and 60 days.
- Custom plan durations and configurable start dates.
- Balanced daily reading portions based on the 604-page Madinah Mushaf.
- Automatic calculation of daily page ranges and target completion dates.
- One active khatma plan at a time.

### Progress Tracking

- Daily and cumulative reading progress.
- Completed pages, remaining pages, and overall completion percentage.
- Individual progress tracking across all 30 Juz.
- Schedule status indicating whether the user is on track, ahead, behind, or overdue.
- Dynamic khatma progress preview on the home page.

### Integrated Mushaf Reading

- Resume reading directly from the next unread page.
- Explicit page completion confirmation before recording progress.
- Automatic advancement to the next page after confirmation.
- Focus mode and existing Quran reading tools.
- Manual recording of consecutive pages for users reading from a physical Mushaf.
- Independent khatma progress without modifying regular Quran reading bookmarks or preferences.

### Plan Management & History

- Reschedule remaining pages without losing recorded progress.
- Cancel the active plan through an explicit confirmation.
- Automatically archive completed khatmas in a local completion history.
- Start a new khatma while retaining previous completion records.
- Locally persisted plans and reading progress without requiring an account.

Khatma schedules and reading positions are derived from the same local Madinah Mushaf dataset used by the Quran reader.

Progress is recorded only through explicit user confirmation, not simply by opening or navigating between Quran pages.

## Qibla Finder

Qurb calculates the Qibla direction locally using geographic coordinates and spherical trigonometry, without relying on an external Qibla API.

- Location-based bearing calculation relative to true north.
- Static compass available without device orientation sensors.
- Interactive SVG compass with real-time device orientation.
- Visual alignment feedback and calibration guidance.
- Permission handling and graceful fallback for unsupported devices.
- Locally saved coordinates for offline direction calculation.
- User-controlled deletion of saved location data.

Live compass functionality requires a secure context, compatible device sensors, and the necessary permissions. Sensor accuracy may vary depending on the device, magnetic interference, and heading reference.

## Progressive Web App

- Installable on supported desktop and mobile devices.
- Custom installation experience and application update notifications.
- Offline Quran reading and calendar calculations.
- Quran khatma planning and progress tracking using locally available data.
- Offline Qibla direction calculation using previously saved coordinates.
- Service Worker caching for application resources and local datasets.
- IndexedDB caching for selected API responses.
- Locally persisted bookmarks, preferences, favorites, daily worship progress, and khatma history.

Offline availability requires the relevant application resources and data to have been cached or saved beforehand.

Features that rely on external APIs may require an internet connection.

## Tech Stack

| Category              | Technology                                |
| --------------------- | ----------------------------------------- |
| Framework             | Angular 22                                |
| Language & Styling    | TypeScript, SCSS                          |
| Architecture          | Standalone Components, Lazy-loaded Routes |
| State Management      | Angular Signals, RxJS                     |
| Icons & Notifications | Lucide Angular, ngxpert Hot Toast         |
| Browser APIs          | Geolocation API, Device Orientation API   |
| Visualization         | SVG, CSS                                  |
| PWA                   | Angular Service Worker, Web App Manifest  |
| Storage & Caching     | Local Storage, IndexedDB                  |
| Testing               | Node.js Test Runner                       |
| Deployment            | Vercel                                    |

## Project Structure

```text
public/
  data/
  icons/
  manifest.webmanifest

src/app/
  core/
  features/
    home/
    quran/
    khatma/
    prayer-times/
    qibla/
    azkar/
    hadith/
    daily-wird/
    calendar/
    favorites/
  shared/

tests/
  qibla.test.mjs

ngsw-config.json
```

## Data Sources

| Feature          | Source                                                    |
| ---------------- | --------------------------------------------------------- |
| Quran            | Local Madinah Mushaf dataset (Hafs narration)             |
| Quran Khatma     | Local Madinah Mushaf page and Juz metadata                |
| Tafsir           | Al-Tafsir Al-Muyassar                                     |
| Prayer Times     | AlAdhan API                                               |
| Qibla Direction  | Local spherical trigonometry using geographic coordinates |
| Azkar            | Islamic App API                                           |
| Hadith           | Hadith dataset via jsDelivr                               |
| Islamic Calendar | Islamic civil calendar via Intl.DateTimeFormat            |

Quran reading uses **KFGQPC Hafs** typography. This implementation does not imply official certification or endorsement by the King Fahd Glorious Quran Printing Complex.

Calculated Hijri dates may differ from official moon-sighting announcements.

## Getting Started

### Installation

```bash
git clone https://github.com/MahmoudMo99/qurb.git
cd qurb
npm install
```

### Development

```bash
npm start
```

Open `http://localhost:4200`.

### Production Build

```bash
npm run build:prod
```

Build output: `dist/qurb/browser`

### Unit Tests

```bash
node --test tests/qibla.test.mjs
```

Qibla calculation tests cover geographic reference cases, invalid coordinates, and undefined bearing scenarios.

### Test PWA Locally

```bash
npx serve -s dist/qurb/browser -l 8080
```

Run a production build before testing offline functionality.

Physical-device testing of geolocation and live compass functionality requires a secure context, such as an HTTPS preview deployment.

## Design & Accessibility

- Arabic-first, RTL-native responsive interface.
- Islamic-inspired design with green, gold, and warm neutral colors.
- IBM Plex Sans Arabic and KFGQPC Hafs typography.
- Reusable components, accessible interactions, and consistent UI states.
- Responsive Bento Grid and dynamic progress indicators.
- Interactive SVG visualizations.
- Distraction-free Quran reading through focus mode.
- Reduced-motion support and SEO-friendly metadata.

## Privacy & Local Data

- No account or authentication required.
- User preferences and worship progress are stored locally.
- Quran khatma plans, reading progress, and completion history remain in local browser storage.
- Khatma scheduling and progress calculations are performed on the device.
- Selected API responses are cached using IndexedDB.
- Qibla direction is calculated directly on the device.
- Saved Qibla coordinates can be deleted by the user.
- Location and orientation permissions are requested through explicit user interactions.

Locally stored personal data is specific to the browser and device being used. Clearing browser storage may remove saved preferences, reading progress, and worship history.

## Roadmap

- Dedicated Ramadan experience.
- Monthly and yearly worship progress insights.
- Quran audio recitations and additional tafsir resources.
- Hadith explanations and Prophetic biography (Seerah).
- Enhanced prayer reminders and offline capabilities.
- Performance improvements and dark mode.

## Author

Built with care by **Mahmoud Mohamed**.

[GitHub](https://github.com/MahmoudMo99) · [Portfolio](https://mahmoud-mohamed-portfolio.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/mahmoud-mo-mahmoud/)

## License

This repository currently does not include an open-source license.

All rights reserved © 2026–2027 Mahmoud Mohamed.
