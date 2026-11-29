# Preview Comparison — Story 6.3

Reference: `design/preview/preview-yunnan.html`

Compared the customer home in Chromium at 1440 × 900 and 390 × 844, with story and menu navigation reviewed at both widths. Screenshots were captured in the local temporary directory.

## Latest Story 6.3 update

- **Favorites styling:** Matched the preview's sticky gradient toolbar, cream item area, Bitter and Inter typography, tab treatments, image proportions, card spacing, and thin dividers. The Latin fonts are served locally; bilingual item names, live prices, and the illustrative-photo disclosure remain. This styling change was not tested, as requested.
- **Visit Us and Favorites:** Get Directions now opens the same sourced map in a new tab. The visual-only Favorites button is labeled **AI Decides**.
- **Menu card layout:** The previous full-width **Add to order** link sat below dish options. Each card now has a compact **Add +** button between the dish name and price, with a dish-specific accessible name. It uses the existing cart action and selected options.
- **Header:** Previously, only Home and Our Story had a blended header. The header now overlays the menu's burgundy introduction and blends into the private staff view's cream background, as well as both photo heroes. It darkens on scroll or when mobile navigation opens.
- **Verified:** 50 unit tests, lint, build (including TypeScript), and six Playwright tests passed. The local order browser test checked the name/button/price positions and confirmation centering at 1440px and 390px, plus cart retention, submission failure, retry, and confirmation. The local staff browser test verified sign-in, authorized order reads, and status persistence.

## Revised Story 6.3

| Area | Before the revision | Preview reference and alignment |
|---|---|---|
| Confirmation | The success section rendered outside the padded order layout. | Place the success card inside the menu's content gutter, center it at both widths, and focus the confirmation heading after persistence succeeds. |
| Menu navigation | Basic search and category links above or beside an ungrouped list. | Use the preview's sticky desktop category sidebar, clearable search, compact mobile search and category picker, and active category styling. The active category follows navigation and scrolling. |
| Menu items | Individual full-width dish sections. | Use category headings and compact rows in a desktop grid and a mobile column, with visible hover and keyboard-focus treatments. Names, prices, and options still come from the live menu. |
| Floating controls | Order shortcut appeared on Home and Our Story only. | Keep both controls visible on Home, Our Story, and Menu, including checkout and confirmation. Order Now opens the menu or jumps to the current order on it. AI Decide is labeled as disabled and performs no action. |
| Favorites | Availability notice with a menu link and decorative artwork. | Mirror the preview's heading and actions with Let AI Decide and View Full Menu. Add All highlights, Noodles & soup, Small plates, and From the wok filters and a two-column grid that stacks on mobile. The cards show a limited selection of active workbook dishes at their live prices, labeled as highlights until favorites are confirmed. The same stock photos from the preview illustrate the categories; they are labeled as illustrative, with category artwork as a fallback. |
| Visit Us | Photo and a notice that details were pending. | Overlay the heading on the illustrative photo; put the address, hours, phone, and directions from `docs/yunnan/yunnan_info.md` in the companion panel. The panel identifies address, hours, and phone as third-party information to confirm with the restaurant. |
| Header | An opaque bar sat above the photo. | Blend the customer header into the Home and Our Story images at the top, darken it on scroll or when mobile navigation opens, and retain the solid header on views without a photo hero. |

The revision was implemented without running tests or desktop/mobile browser verification, at the owner's request. The earlier review and results below describe the initial implementation.

## Home comparison before alignment

| Area | Preview reference | Current frontend before Story 6.3 | Alignment and rationale |
|---|---|---|---|
| Hero size/composition | Photo-led hero fills the initial viewport below the header at desktop and mobile. | The desktop hero was capped at 760px, exposing the next section 62px before the bottom of a 900px viewport. The mobile hero already filled the remaining viewport. | Remove the home hero's desktop height cap while retaining the sticky header, readable overlay, illustrative-photo label, and responsive four-action layout. |
| Home navigation | Home, Menu, Our Story, Visit Us, and a menu CTA. | Home, Menu, Our Story, and Order pickup; no Visit Us shortcut. | Add a Visit Us navigation action that scrolls to the home location section, including when selected from another view. |
| Hero actions | Full Menu, Your Favorites, Find Our Location, and Order Now. | Full menu and Our story only. | Add all four controls. Full Menu and Order Now open the authoritative live menu; Your Favorites targets the favorites-information section; Find Our Location targets Visit Us. |
| Favorites section | Six sample dish cards, filter tabs, imagery, descriptions, prices, and AI controls. | A general menu-discovery message and decorative mark; no cards or favorites claim. | Rename and style the section as Your Favorites, but explicitly say restaurant-confirmed favorites are not available yet and direct customers to the live menu. Do not copy sample dishes, prices, descriptions, media, or AI behavior from the preview. This data limitation remains intentional. |
| Floating controls | Floating AI and Your Order controls over the home and menu. | No floating controls. | Add a single floating Order Now action on customer home/story views; it opens the existing live menu flow. Do not add the preview's deferred AI control. The menu already exposes its cart/checkout, so the floating CTA is omitted there to avoid overlaying order controls. |
| Visit Us | A photo-led Visit Us panel includes an address, hours, phone number, and directions. | A photo-led panel explains that location details are pending restaurant verification. | Label the panel Visit Us and retain the illustrative photo and verification notice. Do not copy the preview's unverified third-party business details or create a directions link. |
| Footer | Brand, copyright, and links to story, menu, visit, and external contact/social destinations. | Brand, pickup/no-payment note, stock-photo disclosure, and private Staff link. | Retain the honest footer and staff entry; do not invent copyright year, contact, social, or business information. |

## Responsive and interaction observations

- At 1440px, the preview's four hero controls fit in one row; at 390px, they wrap into a compact two-column grid. The location card remains a single-column photo/content panel on mobile.
- The current header uses a keyboard-operable menu toggle at mobile widths. Keep Escape-to-close, focus return, visible focus, and the private Staff entry outside customer navigation.
- The full menu is live data, not the preview's static sample menu. Keep search, category navigation, available options, cart, checkout, and trusted server-side order flow unchanged.
- No functional AI recommendation action is added. The reference's fake favorites and unverified location details are not reproduced.

## Story and menu review

| Area | Preview reference | Current frontend and decision |
|---|---|---|
| Our Story | Editorial photo-led hero, content/image composition, and sign-off. | The current story view follows the same composition and remains intact. Stock images are explicitly identified as illustrative and not verified restaurant dishes. |
| Full Menu | Static sample items, prices, search/category navigation, and AI controls. | The customer menu reads the active workbook-backed Supabase menu, with live search/category navigation, options, cart, and checkout. Do not import preview sample items/prices or add an AI action; the full menu and ordering flow remain unchanged by this alignment. Desktop category links and mobile category selection remain responsive. |

## Remaining intentional differences / decisions

- Restaurant-confirmed favorite items/media are not available, so the Favorites section remains an honest availability notice instead of fabricated cards.
- Restaurant address, phone, hours, directions, external contact/social links, and verified restaurant photography remain unconfirmed; the preview values/assets are not treated as authoritative.
- The preview's AI controls are visual-only references for this story and remain absent because AI recommendations are deferred.

## Verification

- Chromium verified the four hero actions, section focus and scroll, mobile navigation dismissal, no horizontal overflow, and reduced-motion behavior. The live-menu browser test checked the workbook's `Rice / 米饭` at $1.50 on desktop and mobile and verified that floating order navigation preserves the cart and checkout draft.
- The local customer browser flow verified error and retry behavior, with confirmation shown after successful submission. The staff browser flow verified sign-in, authorized order reads and a status change that persisted on revisit.
- Lint, typecheck, build, client asset scan, 50 unit/component tests, coverage, 48 database assertions and six Playwright tests passed. The capacity test accepted eight submissions and rejected four.
