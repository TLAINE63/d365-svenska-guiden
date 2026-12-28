# Supabase Functions

- Webinar scheduling: `webinar_mailer_tick` gates the existing mailer on pending work; job 486 is inactive without work, hourly otherwise and every 5 minutes within 24 hours of start or while a recording mail is pending; `webinar-newsletter-cleanup-daily` owns retention cleanup. Keep the existing unmanaged callback authentication unchanged.
