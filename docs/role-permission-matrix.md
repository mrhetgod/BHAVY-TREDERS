# Role Permission Matrix

| Capability | Guest | Registered Customer | Permanent Customer | Dealer / Distributor | Sales Executive | Admin | Super Admin |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Browse catalog | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Submit inquiry / RFQ | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Place direct order | No | Yes | Yes | Yes | No | Yes | Yes |
| View contract pricing | No | No | Yes | Yes | Yes | Yes | Yes |
| Access order history | No | Yes | Yes | Yes | Scoped | Yes | Yes |
| Repeat previous orders | No | Yes | Yes | Yes | No | Yes | Yes |
| Download invoices | No | Yes | Yes | Yes | Scoped | Yes | Yes |
| Manage dealer leads | No | No | No | Scoped | Yes | Yes | Yes |
| Create quotations | No | Scoped | Scoped | Scoped | Yes | Yes | Yes |
| Approve quotations | No | No | No | No | Scoped | Yes | Yes |
| Manage catalog | No | No | No | No | No | Yes | Yes |
| Manage inventory | No | No | No | No | No | Yes | Yes |
| Manage users / staff | No | No | No | No | No | Yes | Yes |
| View audit logs | No | No | No | No | No | Scoped | Yes |
| Configure platform | No | No | No | No | No | Scoped | Yes |

## Notes

- `Scoped` means permission depends on ownership, territory, assigned account, or explicit approval rights.
- The NestJS RBAC layer currently enforces role checks on protected controllers and is ready for finer resource-level rules.
- The portal UI in `apps/web/src/app/portal/[role]/page.tsx` reflects the intended workspace shape for each role.
