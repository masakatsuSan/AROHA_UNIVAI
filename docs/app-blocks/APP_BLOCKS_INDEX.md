# AROHA app-block inventory

“App blocks” are the independently specifiable screen regions and reusable UI units used to assemble AROHA pages. Each block must have a purpose, data contract, interaction contract, permission boundary and loading/empty/error state.

## Shells
- Public/auth shell
- Student application shell
- Operator CMS shell
- Super Admin shell

## Student blocks
- Student header and academic context switcher
- Continue learning / resume card
- Subject cards and subject grid
- Unit accordion/list
- Chapter and topic navigator
- Topic theory section renderer
- Formula / derivation block
- Worked example block
- Figure/diagram block
- Topic PYQ list
- PYQ question detail and solution panel
- Progress indicator
- Bookmark action
- Content report modal
- Search results and no-result state

## Operator blocks
- Assignment/scope selector
- Assigned-subject table/cards
- Coverage summary
- Academic tree editor
- Unit/chapter/topic editor forms
- Structured theory editor
- PYQ picker and question form
- Topic mapping selector
- Student preview
- Completeness checklist
- Review status timeline
- Revision comparison panel

## Super Admin blocks
- Global KPI cards
- Funnel/retention charts
- Subject content coverage table
- Content gap queue
- Operator assignment panel
- Review decision panel
- Student 360 profile header and activity timeline
- Audit log explorer
- Privacy/export request queue

## Contract checklist for every block
1. What user task does it support?
2. Which route/page owns it?
3. What data is required and where does it come from?
4. Which actions can it perform?
5. Which role/permission can use it?
6. What are loading, empty, validation, error and success states?
7. What analytics events are emitted?
8. What keyboard/accessibility behavior is required?
9. What mobile layout changes are required?
10. What tests prove the block works?

Do not build a block as a static visual if the specification describes an action. Do not create a separate component for every tiny text wrapper; use reusable primitives with clear contracts.
