# Qurb | قُرب

<p align="center">
  <strong>Qurb</strong> is a modern Arabic Islamic Progressive Web App that brings Quran reading, prayer times, azkar, hadith, daily worship tracking, and the Islamic calendar into one calm, responsive, RTL-first experience.
</p>

<p align="center">
  <a href="https://qurb-islamic.vercel.app/home"><strong>Live Demo</strong></a>
  ·
  <a href="https://github.com/MahmoudMo99/qurb">GitHub Repository</a>
</p>

---

## Overview

**Qurb | قُرب** is an Arabic-first Islamic web application built with **Angular 22**, designed to support everyday Islamic activities through a focused, accessible, and responsive experience.

Built with standalone components, Angular Signals, RxJS, and lazy-loaded routes, Qurb follows a modern frontend architecture with local data persistence and Progressive Web App capabilities.

No account or authentication is required.

## Features

| Feature              | Capabilities                                                                              |
| -------------------- | ----------------------------------------------------------------------------------------- |
| **Quran**            | Surah search, Mushaf reading, tafsir, focus mode, reading bookmarks, and offline access.  |
| **Prayer Times**     | Location-based prayer times and upcoming prayer tracking.                                 |
| **Azkar**            | Searchable categories, repetition counters, and independent morning and evening progress. |
| **Hadith**           | Selected Arabic collections, search, and available hadith metadata.                       |
| **Daily Wird**       | Daily worship tracking, obligatory prayers, Sunnah Rawatib, and progress management.      |
| **Islamic Calendar** | Gregorian and Hijri dates, Islamic occasions, and Friday reminders.                       |
| **Daily Content**    | Daily Quran verse, hadith, zikr, and quick access to saved reading.                       |
| **Favorites**        | Save and organize surahs, ayahs, azkar, and hadiths.                                      |

## Progressive Web App

- Installable on supported desktop and mobile devices.
- Custom installation experience and application update notifications.
- Offline Quran reading and calendar calculations.
- Service Worker caching for application resources and selected API responses.
- Locally persisted bookmarks, preferences, favorites, and daily progress.

Features that rely on external APIs may require an internet connection.

## Tech Stack

| Category              | Technology                                |
| --------------------- | ----------------------------------------- |
| Framework             | Angular 22                                |
| Language & Styling    | TypeScript, SCSS                          |
| Architecture          | Standalone Components, Lazy-loaded Routes |
| State Management      | Angular Signals, RxJS                     |
| Icons & Notifications | Lucide Angular, ngxpert Hot Toast         |
| PWA                   | Angular Service Worker, Web App Manifest  |
| Storage               | Browser Local Storage                     |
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
    prayer-times/
    azkar/
    hadith/
    daily-wird/
    calendar/
    favorites/
  shared/

ngsw-config.json
```

## Data Sources

| Feature          | Source                                         |
| ---------------- | ---------------------------------------------- |
| Quran            | Local Madinah Mushaf dataset (Hafs narration)  |
| Tafsir           | Al-Tafsir Al-Muyassar                          |
| Prayer Times     | AlAdhan API                                    |
| Azkar            | Islamic App API                                |
| Hadith           | Hadith dataset via jsDelivr                    |
| Islamic Calendar | Islamic civil calendar via Intl.DateTimeFormat |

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

### Test PWA Locally

```bash
npx serve -s dist/qurb/browser -l 8080
```

Run a production build before testing offline functionality.

## Design & Accessibility

- Arabic-first, RTL-native responsive interface.
- Islamic-inspired design with green, gold, and warm neutral colors.
- IBM Plex Sans Arabic and KFGQPC Hafs typography.
- Reusable components, accessible interactions, and consistent UI states.
- Reduced-motion support and SEO-friendly metadata.

## Roadmap

- Dedicated Ramadan experience and Quran khatma tracking.
- Monthly and yearly worship progress history.
- Quran audio recitations and additional tafsir resources.
- Hadith explanations and Prophetic biography (Seerah).
- Enhanced prayer reminders and offline capabilities.
- Performance improvements and dark mode.

## Author

Built with care by **Mahmoud Mohamed**.

[GitHub](https://github.com/MahmoudMo99) · [Portfolio](https://mahmoud-mohamed-portfolio.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/mahmoud-mo-mahmoud/)

## License

This repository currently does not include an open-source license.

All rights reserved © 2026 Mahmoud Mohamed.
