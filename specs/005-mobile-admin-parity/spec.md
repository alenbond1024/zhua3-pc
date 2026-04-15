# Feature Specification: Admin Mobile Parity and Chinese Calendar Months

**Feature Branch**: `005-mobile-admin-parity`  
**Created**: 2026-03-22  
**Status**: Draft  
**Input**: User description: "1。帮我检查后台所有列表和详情，都要兼容移动端，移动端的交互以日托订单为准；除了UI还有类似日历选择组件，也要用移动端的标准，详情看日托订单的移动端实现。2. 日历的月份改中文，现在月份是英文"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Use admin lists comfortably on a phone (Priority: P1)

An operations user opens any administrative list screen on a narrow viewport (typical phone width). Navigation, filtering, and the list itself behave in a way that matches the established reference: the daycare order list experience. They can reach filters without layout breakage, scan records in a mobile-friendly presentation, and take primary actions without excessive horizontal scrolling of the main work area.

**Why this priority**: Lists are the entry point to most admin work; unusable lists block all downstream tasks on mobile.

**Independent Test**: Pick any in-scope list screen at a narrow viewport and complete: open filters, adjust criteria, view results, trigger a primary row action. Compare interaction pattern to the daycare order list reference.

**Acceptance Scenarios**:

1. **Given** the user is on an in-scope list screen at a narrow viewport, **When** they open and use filtering controls, **Then** controls are usable without the main content being clipped or requiring awkward horizontal panning to operate primary controls.
2. **Given** the user is on an in-scope list screen at a narrow viewport, **When** they browse results, **Then** records are presented in a layout suited to narrow screens (not only a shrunken desktop table if the reference uses an alternate mobile layout).
3. **Given** the user needs a primary action for a row, **When** they invoke it, **Then** the action is reachable and consistent with the daycare order list patterns for overlays (e.g. full-width where the reference does).

---

### User Story 2 - View and work with record details on a phone (Priority: P2)

The user opens a detail view or detail-side panel for administrative records on a narrow viewport. Information is readable, sections adapt to narrow width, and edit or confirmation flows use the same mobile interaction conventions as the daycare order detail experience (including overlay width and touch-friendly targets where applicable).

**Why this priority**: After lists, detail is where users verify and change data; parity here completes the core mobile workflow.

**Independent Test**: For each in-scope detail surface, open at narrow viewport and verify reading, scrolling, and at least one edit or confirm path matches the reference conventions.

**Acceptance Scenarios**:

1. **Given** the user opens an in-scope detail view on a narrow viewport, **When** they scroll through content, **Then** key fields remain legible without requiring horizontal scroll for normal reading.
2. **Given** the user opens an edit or action flow from detail, **When** the flow uses a panel or dialog, **Then** its sizing and behavior align with the daycare order reference for narrow viewports.
3. **Given** multi-column layouts exist on desktop, **When** viewed on a narrow viewport, **Then** they collapse or reflow in line with the reference detail patterns.

---

### User Story 3 - Choose dates with a mobile-appropriate calendar and see Chinese month names (Priority: P2)

The user sets date or date-range filters using calendar-style pickers anywhere in the in-scope admin area. On narrow viewports, the picking experience follows the same mobile standards as the daycare order implementation (e.g. stacked or simplified inputs where that is the reference). Month names in the calendar header (and any equivalent month label in these pickers) are shown in Chinese, not English.

**Why this priority**: Date filtering is common; wrong locale and desktop-only pickers block scheduling workflows on phones.

**Independent Test**: On a narrow viewport, use a date range filter on the reference screen and on other in-scope screens; confirm picker behavior matches the reference. Visually confirm month labels are Chinese on all such pickers.

**Acceptance Scenarios**:

1. **Given** the user uses a calendar-based date or range control on an in-scope screen at mobile width, **When** they open the control, **Then** interaction complexity and layout are consistent with the daycare order mobile date selection approach.
2. **Given** a calendar displays a month name in its header or equivalent, **When** the user views it anywhere in the in-scope admin product, **Then** that month name is shown in Chinese.
3. **Given** the user switches months or navigates the calendar, **When** the displayed month changes, **Then** the month label remains in Chinese.

---

### User Story 4 - Audit coverage and remediation (Priority: P3)

The team maintains a checklist of all administrative list and detail surfaces. Each surface is reviewed against the daycare order reference and gaps are closed until the checklist is complete or explicitly deferred with rationale.

**Why this priority**: Ensures “all lists and details” is met as an accountable scope, not an informal pass.

**Independent Test**: Review the checklist artifact: every in-scope screen is marked pass or documented exception.

**Acceptance Scenarios**:

1. **Given** the audit checklist exists, **When** a stakeholder reviews it, **Then** it enumerates every in-scope list and detail screen (or module) and its status.
2. **Given** a screen is marked incomplete, **When** work proceeds, **Then** it is updated to pass or to a documented exception agreed for the release.

---

### Edge Cases

- **Very small phones**: Primary tasks remain possible without overlapping fixed chrome hiding critical buttons; if the reference already defines minimum supported width, follow it.
- **Landscape vs portrait on mobile**: Layout should remain usable; if the reference favors one orientation for a specific control, document the same expectation.
- **Long text in cells or labels**: Wrapping or truncation should not break layout worse than the reference patterns.
- **Mixed locales**: Month names are Chinese for calendar UI; other UI copy follows existing product language decisions unless separately specified.
- **Screens without lists or details**: Out of scope unless they are part of an in-scope flow (e.g. standalone settings-only pages)—see assumptions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: For every administrative **list** screen in scope, the product SHALL provide a mobile-usable experience aligned with the daycare order list reference, including navigation to filters, presentation of results, and primary row actions.
- **FR-002**: For every administrative **detail** screen (or equivalent detail presentation) in scope, the product SHALL provide a mobile-usable experience aligned with the daycare order detail reference, including readable field layout and overlays for edit or confirmation.
- **FR-003**: For every **calendar-style date or date-range** control used in in-scope admin flows, the product SHALL apply the same mobile interaction standard as the daycare order implementation when the viewport is narrow.
- **FR-004**: For every calendar-style control in in-scope admin flows that displays a **month name**, the product SHALL display that month name in **Chinese** (not English).
- **FR-005**: The team SHALL maintain an **audit checklist** covering all in-scope list and detail surfaces, with each item marked as meeting the reference or documented as a scoped exception.
- **FR-006**: Where desktop and mobile layouts differ, the product SHALL default to the mobile patterns from the reference when viewport width indicates a narrow/mobile layout (per product breakpoint assumptions below).

### Assumptions

- **A-001**: “Administrative” means the same back-office product area that already includes daycare orders; the daycare order list and detail screens are the **normative reference** for patterns and severity of issues.
- **A-002**: “Mobile” is determined by the product’s standard breakpoint for switching to mobile layouts (commonly a width threshold in the sub-tablet range); the same rule used for daycare orders applies everywhere.
- **A-003**: “月份” in scope means month **names** in calendar headers and equivalent month labels in date pickers; other calendar text (e.g. weekdays) follows existing product standards unless a separate change is requested.
- **A-004**: In-scope surfaces are **all current admin list and detail pages** tied to operational data; purely technical or rarely used developer-only tools may be listed as exceptions in the audit if they are not part of routine operations (document any exclusion in the checklist).

### Key Entities

- **Administrative list screen**: A screen whose primary purpose is browsing and acting on multiple records (tables, cards, or similar).
- **Administrative detail screen**: A screen or panel whose primary purpose is viewing or editing a single record or a focused subset of fields.
- **Calendar-style control**: Any UI that lets the user pick a date or range using a calendar grid or month navigation, including embedded pickers in filters.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: **100%** of in-scope list screens on the audit checklist are marked as meeting the daycare order mobile reference, or carry a documented, product-approved exception with a follow-up plan if any remain.
- **SC-002**: **100%** of in-scope detail screens on the audit checklist are marked as meeting the reference, or carry a documented exception under the same rule as SC-001.
- **SC-003**: On a narrow viewport, representative testers complete **primary list tasks** (filter, locate a row, open detail or primary action) on **at least three** distinct in-scope list types without reporting blocking layout issues—using daycare order as the baseline for acceptable behavior.
- **SC-004**: On all in-scope calendar-style date controls, **100%** of visible month name displays use Chinese wording in spot checks across screens.
- **SC-005**: Stakeholder review confirms that date picking on mobile **matches the daycare order standard** in a side-by-side comparison on the same device class.
