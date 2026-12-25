# Mita Homestay – GitHub Pages website

A responsive, static seven-page website for Mita Homestay, Bolpur, Santiniketan.

## Publish on GitHub Pages

1. Sign in at https://github.com and select **New repository**.
2. Name the repository `mita-homestay` and make it public if using GitHub's free Pages plan.
3. Unzip the provided website archive and open the `mita-homestay` folder.
4. Upload all the files and the assets folder **inside** that folder to the repository root (not the outer folder). Commit changes.
5. In Settings > Pages, select Deploy from a branch, then main and / (root). Save. GitHub will display your live site URL after deployment.

## Before accepting new bookings

- Set official phone, WhatsApp number (country code, no plus sign/spaces) and email in `config.js`.
- Confirm real room rates, occupancy and other policies; update the Rooms page as needed.
- The booking page validates dates and prepares a WhatsApp/email message. It does not check real-time availability, collect payments or make confirmed reservations. With no contact details it allows the guest to copy the message only.
- The hero asset is an illustrative concept, not an actual photograph. Replace `assets/hero.webp` with a real property photograph and update the concept captions in Home and Gallery. Replace gallery placeholders with actual room and property photographs when available.
- Update the location and map link in `contact.html` with the exact address.
- Preview locally by opening index.html, or run `python3 -m http.server 8000` in the site folder and open http://localhost:8000.

All page links are relative, so the site works in a repository subdirectory on GitHub Pages. No backend, paid software, API keys or build step is required.

## Version 1.1
Added the Experience page immediately after Rooms in the menu, added a homepage link and updated navigation across all pages. Local experience descriptions reference West Bengal Tourism and Visva-Bharati. Booking flow is unchanged.

## Version 1.2
Updated property facilities to three guest rooms, three attached bathrooms and one kitchen and dining area, consistently on Home, Rooms and Book Now. The booking flow and configuration are unchanged.

## Version 1.3
Replaced the six Experience card illustrations with local, licensed destination photographs. Images are bundled in assets/experience/ and attributed on the page. Existing property details and booking settings are unchanged.

## Version 1.4
Added a private admin dashboard at admin.html, Supabase-managed nightly rates and gallery uploads. The one-time setup is in the separate setup folder. No admin credentials are bundled. Existing booking enquiries and Experience photographs remain unchanged.

## Configured V1.4
Supabase public configuration is supplied. This website uses a shared project with separate Mita tables, storage policies and admin membership. Do not modify global authentication settings. Live admin and public database operations must be tested after deployment.
