# VisualSec administration

Apply database migrations through `007_team.sql` before starting the updated application. Use a registered account whose identity you have verified. To assign the first superadmin from the project root run:

    node scripts/grant-admin.mjs person@example.com superadmin

The command adds that role and signs the account out of existing sessions. No default credentials are created. Use the account's existing password at `/admin/login`. The team session lasts eight hours and uses the same cookie as storefront login. Signing in through the regular customer form does not enable admin tools. Use HTTPS outside local development.

- Staff can approve or decline pending publisher requests from other users, manage inbox statuses, reply through their email client, and create or edit unpublished drafts.
- Admins also publish or unpublish articles, update site introductions, publish official software, review publishers and submissions, inspect the marketplace audit log and suspend or restore customers.
- Superadmins can also manage team access under Users. Team assignments in the panel require verified email. Changing access or account status invalidates existing sessions. No one can change their own access from the panel. Removing team access keeps any customer or publisher roles.

The catalog uses the same publication and review tools as Products. Only published listings appear in the public store. Blog changes are stored as overrides for built-in articles or as new posts. Unpublishing moves an article to drafts. New articles use the VisualSec blog cover. Page editing covers the title and intro on Home, Services, About Us and Contact Us.

The contact form saves new messages in PostgreSQL. It no longer sends to Formspree, imports no previous inbox history, and does not send outgoing email. Reply by email opens your mail client. Update the message status after replying.
