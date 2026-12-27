# Shared app blocks and primitives

## Application-level primitives
- `AppShell`: mounts the correct shell by route/role and handles global providers.
- `PageHeader`: title, description, breadcrumbs and page-level actions.
- `Breadcrumbs`: hierarchy-aware navigation using stable links.
- `LoadingState`: skeleton or concise progress state; no layout jump where possible.
- `EmptyState`: explains why there is no data and provides a valid next action.
- `ErrorState`: human-readable recovery action; never exposes stack traces.
- `ConfirmDialog`: confirms destructive or privileged operations.
- `Toast/InlineNotice`: reports success/failure without losing form context.
- `DataTable`: sorting/filtering/pagination with accessible table semantics.
- `FormField`: label, help text, validation and error association.
- `StatusBadge`: controlled status vocabulary, not arbitrary free-form colours.
- `Modal/Drawer`: focus management, Escape behavior and accessible labels.

## Component quality rules
- Every component receives typed-by-contract props documented in JSDoc or colocated schema where useful.
- Avoid duplicating server state in local component state.
- Use query/cache invalidation after mutations.
- Ensure buttons expose disabled/loading states and do not double-submit.
- Use semantic HTML and keyboard-accessible interaction.
- Responsive behavior must be explicit; do not rely on desktop-only hover controls.

## Events
Emit analytics for meaningful user tasks at the feature level, not from low-level decorative primitives. Do not fire duplicate events from both component and page for the same action.
