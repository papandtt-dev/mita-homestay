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
