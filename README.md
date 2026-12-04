# Tutor Tracker

Tutor Tracker (Sổ gia sư) is a local-first app for independent tutors. It brings weekly schedules, lesson attendance, and tuition reports into one place, with a Vietnamese interface.

## What you can do

- **Plan lessons** with recurring weekly schedules and a monthly calendar.
- **Record attendance** directly from the calendar. Mark each lesson as taught or cancelled, and record a reason for cancellations.
- **Summarize tuition** for a month or a custom date range. Reports count taught lessons and preserve the rate recorded for each one. Copy an itemized message to share with a parent.
- **Forecast income** from saved schedules or try a different schedule before committing to it.
- **Back up and restore** students, schedules, and lesson history using a JSON file.

## Quick start

Install Node.js 22.13 or later. The first launch needs an internet connection to install dependencies.

### Windows

Download the repository as a ZIP from **Code → Download ZIP** and extract it.
Open the extracted folder and double-click `Mo So gia su.bat`. Keep that
window open while using the app. Close it to stop the app. You can put a
shortcut to the batch file on your desktop.

### macOS and command line

If you use Git, clone the repository and launch it with these commands:

```sh
git clone https://github.com/nntvi/tutor-tracker.git
cd tutor-tracker
npm run open
```

The launcher installs dependencies, builds the app, and opens it in your browser at `http://127.0.0.1:3000`. If that port is occupied, it tries the next available port. On macOS, you can also double-click `Mo So gia su.command`. Press **Ctrl+C** in the terminal to stop the app.

## Everyday workflow

| In the app | What to do |
| --- | --- |
| **Lịch dạy** · Calendar | Use **+** on a date to add a student with that start date, or select a lesson to record attendance. |
| **Học viên** · Students | Edit a student's weekly schedule and rate. Use **Ngừng học** to stop scheduling new lessons while keeping their attendance history. |
| **Học phí → Thực tế** · Tuition reports | Select a month or **Tính theo khoảng ngày** (custom date range). Choose **Tin nhắn → Sao chép** to copy a parent-ready summary. |
| **Học phí → Dự tính** · Forecast | Estimate tuition from saved schedules or add a trial schedule for comparison. |

## Data and backups

The app runs on your machine and stores its SQLite database outside the repository. On macOS, the default path is `~/Library/Application Support/tutor-tracker/tutor-tracker.db`. A fresh installation starts with an empty database.

To move your data to another computer, open **Sao lưu → Tải xuống** on the original machine. Transfer the JSON backup separately, then use **Sao lưu → Khôi phục** on the new machine. Restoring replaces the destination database, so download a backup of its current data first if you need to keep it.

For development or testing, set `TUTOR_TRACKER_DB_PATH` to use a separate database.

```sh
TUTOR_TRACKER_DB_PATH=/tmp/tutor-tracker-test.db npm run open
```

Built with Next.js, TypeScript, shadcn/ui, and SQLite.
