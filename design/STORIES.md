# Stories — Yunnan Tasty Garden

## Table of Contents
- [Story 1: Test Infrastructure](#story-1-test-infrastructure)
- [Story 2: Application Shell](#story-2-application-shell)
- [Story 3: Supabase Data and Access Foundation](#story-3-supabase-data-and-access-foundation)
- [Story 4: Customer Menu](#story-4-customer-menu)
- [Story 5: Cart and Pickup Order Submission](#story-5-cart-and-pickup-order-submission)
- [Story 6: Staff Order Management](#story-6-staff-order-management)
- [Checkpoint 1 After Story 6](#checkpoint-1-after-story-6)
- [Story 6.1: Customer UI Design Refinement](#story-61-customer-ui-design-refinement)
- [Story 6.2: Full Menu from Workbook](#story-62-full-menu-from-workbook)
- [Story 6.3: Preview Comparison and Frontend Alignment](#story-63-preview-comparison-and-frontend-alignment)
- [Story 6.4: Mobile Menu and Navigation Refinement](#story-64-mobile-menu-and-navigation-refinement)
- [Checkpoint 2 After Story 6.4](#checkpoint-2-after-story-64)
- [Story 6.5: Hero Order Now Navigation](#story-65-hero-order-now-navigation)
- [Story 6.6: Rules-Based AI Decides FAQ and Menu Helper](#story-66-rules-based-ai-decides-faq-and-menu-helper)
- [Story 7: Admin Menu Management](#story-7-admin-menu-management)
- [Deferred Scope](#deferred-scope)

## Story 1: Test Infrastructure
- **Depends on**: none
- **Enables**: Story 2
- **Builds**: Tool-neutral automated test foundation and organization.
- **Acceptance Criteria**:
  - A documented, repeatable procedure runs unit and integration tests and reports failures.
  - Test boundaries support substitutes for conceptual backend operations without assuming endpoint paths/contracts.
  - A small example demonstrates both failing and passing assertions; coverage collection is supported without imposing a target or tool.
  - The foundation can test safe rendering/XSS cases and verify privileged secret/token leakage is absent from client assets, URLs, logs, and errors.
  - Each subsequent story adds appropriate unit and integration tests alongside the capability; no specific framework, package, path, CI, or test database is selected.
- **Complexity**: M

## Story 2: Application Shell
- **Depends on**: Story 1
- **Enables**: Story 3
- **Builds**: Runnable application shell, navigation, and shared layout responsibility from Architecture.
- **Acceptance Criteria**:
  - The application can be started using the established project procedure and renders a usable primary view and navigation.
  - Layout adapts without horizontal overflow; interactive controls have visible keyboard focus.
  - The shell and shared UI establish the approved palette, typography with fallbacks, and reference spacing guidance in `design/CAPABILITIES.md`, using warm editorial surfaces rather than dashboard-like card grids. Unspecified values and production asset choices remain undecided.
  - Shared controls provide visible focus, hover and selected states where applicable, distinct feedback states, and respect reduced-motion preferences; tests and visual review verify these behaviors as applicable to the shell.
  - Tests cover shell rendering, navigation behavior, and relevant responsive/accessibility states.
  - Add both unit and integration tests appropriate to this increment, alongside implementation.
  - No production menu content, backend behavior, or unapproved route path is fabricated.
- **Complexity**: M

## Story 3: Supabase Data and Access Foundation
- **Depends on**: Story 2
- **Enables**: Stories 4, 5, and 7
- **Builds**: Supabase persistence boundary and conceptual menu/order data access required by customer, staff, and admin stories.
- **Acceptance Criteria**:
  - The data model can represent active menu items, prices, item-specific options, orders, customer contact fields, pickup choice/time, status, and confirmation identifiers.
  - The implementation uses Supabase but does not assume a plan, auth product, API contract, schema detail, or trusted execution mechanism not yet approved.
  - Public menu access is separated from private order/customer data and privileged menu operations.
  - Privileged credentials are absent from browser-delivered assets.
  - Tests verify unauthorized order reads/writes are denied, no privileged credentials are exposed in assets/URLs/logs/errors, and any implemented client/backend traffic uses secure transport.
  - Before implementation, the owner resolves whether order lines preserve item/price/option snapshots; the story does not silently choose.
- **Complexity**: L

## Story 4: Customer Menu
- **Depends on**: Story 3
- **Enables**: Stories 5 and 7
- **Builds**: Customer menu area, menu data display, and applicable option presentation.
- **Acceptance Criteria**:
  - Customers can browse active menu items with current names, descriptions, prices, and only the options configured for each item.
  - Inactive/unavailable items are not orderable; loading, empty, and service-error states are clear and never substitute unverified preview dishes/prices.
  - Menu content is safely rendered as untrusted data.
  - Keyboard and assistive-technology users can navigate item/category content with meaningful labels and visible focus.
  - Tests cover active/inactive items, loading/empty/error cases, data display, keyboard access, and inert rendering of malicious-looking text.
  - Verified menu/options are supplied before production use.
- **Complexity**: M

## Story 5: Cart and Pickup Order Submission
- **Depends on**: Stories 3 and 4
- **Enables**: Story 6
- **Builds**: Customer cart/checkout, trusted order-submission operation, persistence, and confirmation response.
- **Acceptance Criteria**:
  - Customers can add items, choose applicable options, review/change/remove selections, and provide required name/phone with optional email/notes.
  - Customers can choose ASAP or scheduled pickup. Scheduled slots are 15 minutes, require 30 minutes’ notice, are within daily 11:00 a.m.–9:30 p.m. hours, and allow at most 8 orders per slot. Final cutoff and ASAP capacity remain unresolved.
  - Trusted server-side processing revalidates active items/options and authoritative prices and atomically enforces pickup timing/capacity; browser-only checks are insufficient.
  - Duplicate and abuse controls apply server-side without blocking a customer solely for sharing an IP. Exact thresholds/challenges remain undecided.
  - A confirmation number appears only after successful storage; rejected/failed submission never appears successful.
  - No payment, delivery, Square transmission, email/text notification, or status lookup is implied.
  - Unit/integration negative tests cover missing/invalid fields, inactive/forged items, option/price tampering, duplicate attempts, failed persistence, legitimate shared-IP users, concurrent slot-capacity races, and safe handling of customer notes.
- **Complexity**: L

## Story 6: Staff Order Management
- **Depends on**: Story 5
- **Enables**: Story 6.1
- **Builds**: Private staff login/dashboard, order display, and status update responsibilities.
- **Acceptance Criteria**:
  - Unauthenticated visitors cannot open the private view or retrieve order/customer details.
  - Authenticated staff can see submitted order contents/options, pickup choice/time, confirmation identifier, and necessary contact details.
  - Staff can update status to new, preparing, ready, completed, or cancelled; changes persist and appear on revisit.
  - Staff cannot perform admin-only menu changes.
  - Loading, empty, and failure states are clear and accessible.
  - Tests cover anonymous/unauthorized access, staff permission boundaries, status persistence, sensitive diagnostic-data leakage, and safe rendering of stored content.
  - If cookie-based sessions are selected, cross-origin state-changing requests without valid CSRF protection are rejected.
  - Authentication provider, session/token approach, and detailed policy remain undecided until implementation planning.
- **Complexity**: L

## Checkpoint 1 After Story 6

This checkpoint is a review gate, not a story or dependency-graph node. Stop here for developer review before Story 7.

**Manual verification**
- Use clearly identified synthetic test menu data—not preview samples presented as verified—to browse, configure options, edit a cart, and submit a pickup order.
- Verify persisted order details and confirmation number; simulate failed persistence and verify no success confirmation appears.
- Sign in as staff, view that order, update its status, and verify it remains updated.
- Verify anonymous users cannot retrieve order or contact information.
- Exercise price/item/option tampering, duplicate submissions, legitimate shared-IP customers, and near-capacity concurrent scheduled requests.

**Architecture/security review**
- Confirm customer UI → data boundary → trusted operation → Supabase flow and staff order visibility match Architecture.
- Review public/private access, authorization, safe rendering, token/secret/log/error handling, secure transport, capacity atomicity, and any conditional CSRF/third-party controls.
- Confirm test infrastructure supports unit/integration and relevant negative tests without an unapproved tool choice.
- Review production service-state monitoring readiness, including whether the owner, method, provider, and configuration have been decided; unresolved choices remain open and monitoring must not be represented as implemented without evidence.

**Decision point**
- Review verified menu/options and temporary test-data handling; final cutoff; ASAP capacity; timezone; Supabase plan/auth/policies; hosting/region/environment; backup/recovery; order-time snapshots; and browser/accessibility targets.
- Run the full test suite and exercise the running application using project-established procedures; no specific command/tool is prescribed here.

## Story 6.1: Customer UI Design Refinement
- **Depends on**: Story 6; Checkpoint 1 After Story 6 (review gate, not a story)
- **Enables**: Stories 6.2 and 7
- **Builds**: Customer-facing home, menu, and story presentation; shared branded navigation/footer; responsive layouts and interactions, preserving existing ordering and staff capabilities.
- **Acceptance Criteria**:
  - The home experience follows the preview’s composition: branded navigation, photo-led hero and calls to action, menu/favorites discovery, and visit/location information. The story area follows its editorial hero, image/content layout, and sign-off composition. The full menu presents its introduction, category navigation/search, and responsive controls.
  - Desktop and mobile visual review compares these areas to `design/preview/preview-yunnan.html`; layout adapts without horizontal overflow, including mobile navigation and menu controls.
  - Customers can navigate between home, full menu, and story areas. Staff functionality remains private and accessible through its existing mechanism, not presented as a public customer destination.
  - Live active menu data remains authoritative for item names, prices, applicable options, availability, and orderability. Preview sample dishes/prices and third-party business details are not presented as verified. No backend field or operation is added just to reproduce static preview content; where confirmed favorites or media data are unavailable, the interface does not make fabricated operational claims.
  - No functional AI recommendation control or other deferred feature is introduced.
  - Existing cart editing, item options, checkout fields, pickup rules, order persistence, confirmation only after successful storage, and staff authorization/status behavior continue to work.
  - Navigation and controls are keyboard-operable with visible focus; headings and labels are semantic; loading/error/status feedback is accessible; text and contrast are legible; reduced-motion preferences are respected.
  - Unit and integration tests cover changed navigation, menu-data rendering, responsive/state behavior, and preservation of ordering/staff flows. Changed rendering paths keep untrusted menu and customer text inert and include relevant XSS negative tests. Client assets, URLs, logs, and user-facing errors expose no privileged secrets/tokens or unnecessary customer data.
  - Existing project security and quality requirements remain applicable; only checks actually run are reported.
- **Complexity**: L

## Story 6.2: Full Menu from Workbook
- **Depends on**: Story 6.1
- **Enables**: Story 6.3
- **Builds**: Import of the owner-approved `docs/yunnan/menu-yunnan.xlsx` menu and prices into the existing Supabase-backed menu boundary.
- **Acceptance Criteria**:
  - Customers can browse the workbook's menu categories, items, and prices through the existing active-menu flow. The workbook is the approved source for menu entries and prices; do not substitute preview samples.
  - Inspect and map workbook data faithfully; preserve supplied names and prices, and surface missing, invalid, duplicate, or ambiguous entries for owner decision rather than inventing values, options, availability, or descriptions.
  - Only confirmed item-specific options are offered; unavailable items are not orderable. Importing does not expose private credentials or bypass existing menu authorization.
  - Existing cart, trusted server-side price and option validation, pickup submission, order snapshots, confirmation, and staff workflows remain functional.
  - Unit and integration tests verify representative imported data and prices, invalid or ambiguous input handling, safe rendering, inactive-item rejection, and ordering regressions.
- **Complexity**: L

## Story 6.3: Preview Comparison and Frontend Alignment
- **Depends on**: Story 6.2
- **Enables**: Story 6.4
- **Builds**: A documented comparison of the current frontend with `design/preview/preview-yunnan.html` and frontend changes based on that comparison.
- **Acceptance Criteria**:
  - Compare current desktop and mobile views against the reference and save a Markdown report in `design/preview/build/` describing each observed difference, its current and reference states, and concrete steps to align them.
  - Assess and address the hero size, placement of Full Menu, Your Favorites, Find Our Location and Order Now controls, floating AI and order controls, the Favorites section, and Visit Us; document any remaining discrepancy or blocked decision.
  - After a successful order submission, the confirmation content is properly aligned in its intended layout, without an unintended leftward shift; verify desktop and mobile layouts.
  - Refine the menu search/category navigation panel and actual menu-item presentation to match `design/preview/preview-yunnan.html`, including its selection/active effects. Search, navigation, and selection remain accessible and usable on desktop and mobile, and continue to use live workbook-backed menu data.
  - Widen the menu search/navigation panel to better match the proportions in `design/preview/preview-yunnan.html`, while keeping it usable and responsive.
  - Style category names in the actual menu to match the category-menu styling in `design/preview/preview-yunnan.html`, including its relevant typography, spacing, and visual treatment.
  - Keep menu category navigation visible while scrolling and indicate the category currently in view, such as Rice Noodles. The navigation remains usable on desktop and mobile.
  - When a customer selects Add +, add the item to Your Order and provide clear, accessible confirmation of the addition.
  - Present Your Order in a modern, sleek popup dialog that retains the current design style and works responsively, with keyboard accessibility and reduced-motion support.
  - When an item is added, animate it from its menu item toward the Order Now button instead of relying only on text at the corner. Respect reduced-motion preferences and retain accessible confirmation.
  - Order Now opens the order view with the same behavior as View Your Order; do not show a separate View Your Order button. Display an upper-right badge on Order Now with the current cart item count, updating as items are added or removed.
  - Style the Your Order popup header using the website's existing color palette.
  - Keep order items and their controls compact while readable and usable on desktop and mobile. A row may present the item name (for example, Szechuan Shredded Potato / 炝炒土豆丝), live price (for example, $14.99), selected-options summary (or “No options selected”), quantity with +/− controls, and Remove action. Do not substitute sample values for authoritative cart data.
  - Match the menu's Add + button styling and hover effect to `design/preview/options/preview_02_buttons.html`, while retaining accessible focus and responsive behavior.
  - Adding the same item with the same options again increases its quantity in the existing Your Order row rather than creating a duplicate row. Items with different options remain separate.
  - Keep the AI and Order Now actions visible on every customer-facing page, regardless of the current customer page, with accessible, responsive controls. Do not expose staff/admin areas as public destinations. AI actions remain visual-only; no AI recommendations or other deferred capabilities are introduced.
  - Read `docs/yunnan/yunnan_info.md` and include its opening hours, location, and phone number in Visit Us, using the Visit Us section of `design/preview/preview-yunnan.html` as the layout reference. Use the information document as the source of those details; do not invent or substitute unverified values. If any requested detail is absent or ambiguous, surface it for owner clarification. The Get Directions link opens its map in a new browser tab.
  - Add a customer-facing Your Favorites section following `design/preview/preview-yunnan.html`, including AI Decides and View Full Menu buttons. View Full Menu navigates to the full menu. AI Decides remains visual-only and does not provide AI recommendations. Do not present preview sample dishes or other unverified details as live favorites.
  - On the menu page, replace Add to order buttons with compact Add + buttons beside each item's text, between the item text and price. Preserve add-to-cart behavior and verify the layout on desktop and mobile.
  - At the top of every page with a header, blend the header into that page's hero or background, as appropriate to the reference. Match the preview's appearance and scroll-state transition while retaining readable contrast and visible keyboard focus.
  - Keep the four hero buttons at a normal, usable size when the viewport narrows, with consistent sizing across all four buttons; verify responsive layouts.
  - Replace the broken Beef Fried Rice image in Your Favorites with a suitable image that loads reliably. Treat it as illustrative unless verified as an image of the restaurant's actual dish, and verify that it displays correctly.
  - Remove the disclaimer text: “Address, phone, and hours are from third-party listings. Confirm details and holiday hours with the restaurant.”
  - Match the footer's layout and presentation to the footer in `design/preview/preview-yunnan.html`, including responsive behavior.
  - Update the frontend according to the report while preserving live workbook-backed menu data, cart and checkout, pickup submission and confirmation, and private staff access.
  - Treat AI controls as visual references only; do not introduce functional AI recommendations or other deferred capabilities. Do not present preview sample dishes, prices, imagery, or unverified business details as verified.
  - Verify desktop and mobile layout, accessible keyboard navigation, visible focus, semantic controls, reduced motion, and meaningful feedback; add unit and integration tests for affected UI and ordering/staff regressions.
  - Preserve safe rendering and server-side authorization and validation; tests cover relevant untrusted-content and access-boundary regressions. Record checks actually run and unresolved asset or design decisions.
- **Complexity**: L

## Story 6.4: Mobile Menu and Navigation Refinement
- **Depends on**: Story 6.3
- **Enables**: Story 6.5
- **Builds**: Mobile refinements to menu category selection and customer navigation.
- **Acceptance Criteria**:
  - On the menu page, opening the category dropdown on mobile keeps the dropdown fully within the viewport; it does not overflow either screen edge.
  - At the top of a page, opening the three-bar navigation displays Home, Menu, and Our Story as an overlay above the existing hero/content. The options do not stack into the page or push down the hero.
  - On mobile, AI Decides and View Full Menu buttons have equal widths, appear next to each other, and View Full Menu has no arrow.
  - Verify narrow mobile viewports, keyboard operation, accessible menu open/close behavior, and that the overlay and dropdown remain usable without obscuring required interactions.
- **Complexity**: M

## Checkpoint 2 After Story 6.4

This review gate covers Stories 6.1–6.4. It is not a story or dependency-graph node. Stop for developer review here before Story 6.5; do not treat the checkpoint as passed until its review is explicitly approved.

**Manual verification scenarios**
- On desktop and narrow mobile viewports, navigate among Home, Menu, Our Story, and Visit Us; check responsive headers, the top-of-page navigation overlay, hero actions, and absence of horizontal overflow.
- On mobile, open the menu category dropdown at the viewport edges and confirm it remains fully visible; scroll through categories and confirm the visible navigation tracks the current category.
- Browse the workbook-backed active menu, search and select categories, and confirm category/item styling and prices remain accurate; do not treat preview sample items or imagery as verified restaurant data.
- Add an item, observe the Add + feedback and optional motion, reopen Your Order, change quantity/options, remove an item, and confirm repeated additions with the same options update one row while different option sets remain distinct.
- Verify the Order Now item-count badge and order dialog content update after cart changes; confirm the hero Order Now navigates to the menu while the floating Order Now opens Your Order.
- Submit a valid pickup order and verify persistence and confirmation only after success; simulate or inspect a failed submission and confirm it never appears successful.
- Sign in through the existing staff mechanism, verify staff can view and update the order, and verify unauthenticated visitors cannot access private order/customer details or admin operations.
- Verify keyboard/focus behavior, accessible announcements, reduced-motion behavior, and the mobile AI Decides/View Full Menu controls at the supported viewports; record actual results and evidence without assuming checks passed.

**Architecture/security review questions**
- Do customer pages and UI controls use the approved data boundary and trusted operations, with the server remaining authoritative for active items, options, prices, and order persistence?
- Are public menu access, private staff/order data, and admin-only mutations separated and enforced at trusted boundaries?
- Do cart/order interactions preserve the approved duplicate, shared-IP, pickup timing, and atomic-capacity protections?
- Is customer/menu text safely rendered, and are privileged secrets, tokens, customer details, logs, URLs, and errors handled within the approved security boundaries?
- If cookie sessions or third-party scripts/assets are used, are the corresponding CSRF or source-boundary decisions and negative checks addressed?
- Are secure transport, service-state monitoring, and backup/recovery responsibilities addressed or explicitly left unresolved rather than claimed as implemented?

**Capability and architecture-to-story coverage**

| Initial-scope capability (`design/CAPABILITIES.md`) | Covering stories |
|---|---|
| Pickup-order walking skeleton | Stories 1, 3, 4, 5, and 6 |
| Browse the active full menu | Stories 4, 6.1, 6.2, 6.3, and 6.4 |
| Maintain menu and item options | Story 7 |
| Build and review a pickup cart | Stories 5 and 6.3 |
| Submit ASAP or scheduled pickup | Story 5 |
| Protect order submission from duplicates and abuse | Story 5 |
| Manage incoming orders | Story 6 |

| Architecture component/responsibility (`design/ARCHITECTURE.md`) | Covering stories |
|---|---|
| Customer menu, cart, checkout, and FAQ/menu helper | Stories 4, 5, 6.1, 6.2, 6.3, 6.4, 6.5, and 6.6 |
| Staff dashboard and order-status updates | Story 6 |
| Private admin menu management | Story 7 |
| Shared components, layout, and frontend design system | Stories 2, 6.1, 6.3, 6.4, 6.5, and 6.6 |
| API/data-access boundary and data fetching/state | Stories 3, 4, 5, 6, 6.6, and 7 |
| Trusted operations and Supabase persistence | Stories 3, 5, 6, and 7 |
| Forms, validation, loading/error/success feedback | Stories 4, 5, 6, and 7 |
| Conceptual domain types and shared utilities/configuration | Stories 1, 3, 4, 5, 6, and 7 |
| Menu/order filtering and sorting responsibilities | Stories 4, 6, and 6.6; backend ownership remains undecided |
| Dialog behavior | Stories 6.3 and 6.6; URL-based versus state-based behavior remains undecided |
| Least privilege and staff/admin authorization | Stories 3, 6, and 7 |
| Trusted price/option validation and scheduled capacity | Stories 3 and 5 |
| Duplicate and abuse controls | Story 5 |
| Safe rendering and XSS defenses | Stories 1, 4, 5, 6, 6.6, and 7 |
| Secret, token, and diagnostic-data protection | Stories 1, 3, 6, and 7 |
| Conditional CSRF protection | Stories 6 and 7, if cookie sessions are selected |
| Conditional third-party script controls | Stories 1, 2, 6.1, 6.3, 6.4, and 7, if scripts are introduced |
| Secure transport | Story 3 |
| Backup/recovery and service-state monitoring operations | No explicit implementing story identified; resolve this coverage gap before claiming every architecture responsibility is mapped. |
| Hosting, deployment, and remote-asset boundaries | No explicit implementing story identified; resolve this coverage gap before claiming every architecture responsibility is mapped. |

The tables are a coverage review, not evidence of implementation. Reconcile them against every initial-scope capability and every application component/control in the approved source documents. If any row is missing, unmapped, or contradicted by story scope, identify it for developer decision; do not invent completed behavior or silently expand another story.

**Dependency graph verification**
- Check every story's Depends on entries against the corresponding upstream story's Enables entries and report any mismatch.
- Checkpoint 2 is a review gate only: it does not appear as a dependency node or edge. Story 6.5 remains after this gate and is not part of the checkpoint's 6.1–6.4 review scope.

**Unresolved decisions to review**
- Confirm which menu options and business details (including holiday hours, location, phone, and directions target) are verified by the owner and suitable for production.
- Resolve remaining pickup final-cutoff, ASAP-capacity, timezone, and order-time snapshot decisions.
- Review Supabase plan/products/policies, authentication/session design, trusted execution details, hosting/region/environment, and supported browser/accessibility targets.
- Assign owners and decisions for service monitoring and backup/recovery; review whether these require explicit story coverage.
- Review production asset/font choices, image verification/licensing, third-party request/privacy implications, and any remaining visual or interaction decisions.

## Story 6.5: Hero Order Now Navigation
- **Depends on**: Story 6.4
- **Enables**: Stories 6.6 and 7
- **Builds**: Direct customer navigation from the hero's Order Now action to the menu page.
- **Acceptance Criteria**:
  - Selecting Order Now in the hero navigates the customer to the menu page.
  - The separate floating Order Now control continues to open Your Order.
  - Tests verify hero navigation and preservation of existing cart/order behavior.
- **Complexity**: S

## Story 6.6: Rules-Based AI Decides FAQ and Menu Helper
- **Depends on**: Story 6.5
- **Enables**: none
- **Builds**: A same-page chat window opened by the existing AI Decides control, using deterministic FAQ matching and active-menu filtering without deploying or calling an AI model.
- **Acceptance Criteria**:
  - Selecting AI Decides opens an accessible chat window on the current customer page; customers can type questions, receive answers, continue the conversation, and close the window using keyboard and pointer controls.
  - The helper answers supported restaurant questions from `docs/yunnan/yunnan_info.md`. Business details that are not owner-verified are identified as unverified or withheld until confirmed; it does not invent policies or facts.
  - Customers can ask for menu items matching simple stated needs, including dietary preferences and spice level. Results come only from active menu data and explicitly available item attributes; the helper does not claim unsupported ingredients, dietary suitability, customizations, availability, or preparation details.
  - Allergen responses may show best-guess potential allergens, such as soy or milk, only when clearly labeled as estimates that are not restaurant-verified. The helper never promises a dish is allergen-safe or that an allergen is absent, and directs customers to verify with staff using the restaurant phone number.
  - When no exact FAQ match is found, the helper explains that it could not find an exact match, provides the closest relevant answer when one exists, and includes the restaurant contact number. It does not present a weak or unrelated match as certain.
  - The assistant is explicitly rules-based for this version: no model is deployed, no customer prompt is sent to an AI provider, and no customer-facing AI-generated dish recommendations are introduced. A future model remains outside this story.
  - Customer input and menu/FAQ content are treated as untrusted; rendered text remains inert. The chat exposes no private order/customer data, staff/admin functions, privileged credentials, or unnecessary diagnostic data.
  - Unit and integration tests cover supported and unmatched questions, closest-answer fallback and contact details, active/inactive menu filtering, allergen-estimate caveats, keyboard/accessibility behavior, hostile input rendering, privacy boundaries, and absence of external AI requests or secret leakage.
- **Complexity**: M

## Story 7: Admin Menu Management
- **Depends on**: Stories 3, 4, 6.1, and 6.5
- **Enables**: none
- **Builds**: Separate private admin area for menu item/options maintenance.
- **Acceptance Criteria**:
  - Authorized admins can create/edit menu names, descriptions, prices, availability, spice choices, and add-ons.
  - Validation feedback distinguishes invalid input, save success, and save failure; updates appear in subsequent customer menu reads/orders.
  - Public users and staff without admin authorization cannot edit menu data.
  - Stored/admin-controlled content is safely rendered; tests cover unauthorized writes, invalid values, and XSS-style input.
  - If cookie-based sessions are selected, admin state-changing operations receive the approved CSRF protection and negative tests.
  - Verified menu data is provided before production use; sample preview content remains unverified.
  - Add unit and integration tests for menu form behavior and persisted edits.
- **Complexity**: L

## Deferred Scope

No implementation stories are included for online payment, delivery, Square POS, customer email/text notifications, customer status lookup, multiple staff roles, or customer-facing AI-generated recommendations. Story 6.6 is a deterministic FAQ/menu helper only; reassess security and integration needs before enabling any deferred feature or model.

## Coverage Cross-Check

- **Capabilities:** menu browsing—Stories 4, 6.1, 6.2, and 6.6; menu administration—Story 7; cart/checkout/order submission/abuse protection—Story 5; staff order management—Story 6; frontend design system—Stories 2, 6.1, 6.3, 6.4, 6.5, and 6.6; visual/accessibility and feedback expectations—applicable customer and staff stories.
- **Architecture:** test foundation—Story 1; application shell/shared layout—Stories 2, 6.1, 6.3, 6.4, 6.5, and 6.6; Supabase/data/API/access boundary—Story 3; customer menu and ordering—Stories 4, 5, 6.1, 6.2, 6.3, 6.5, and 6.6; trusted order processing—Story 5; staff area/auth—Story 6; admin area/auth/menu mutations—Story 7; security controls, service monitoring readiness, and operational recovery—applicable stories and checkpoint.
- **Known gaps:** workbook item-specific options and ambiguous or missing fields, production Supabase plan and policies, hosting, backup/recovery, and visual asset decisions remain to be resolved as applicable; implementation-specific decisions recorded in the workflow checkpoint are not undone.
