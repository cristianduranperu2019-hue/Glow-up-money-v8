# Security Specification - Fintax AI

## 1. Data Invariants
- A transaction must belong to the authenticated user (`userId` match).
- Transactions must have a valid date, merchant name, and positive total.
- Metrics are private to the user.
- Document IDs must follow standard patterns.

## 2. The Dirty Dozen Payloads (Rejection Tests)
1. **Identity Spoofing**: Attempt to create a transaction with `userId` of another user.
2. **Resource Poisoning**: Use a 2KB string as a transaction ID.
3. **Ghost Fields**: Add `isVerified: true` to a transaction.
4. **Invalid Type**: Set `total` as a string instead of a number.
5. **State Shortcut**: Manually set `createdAt` to a future date.
6. **Orphaned Writes**: Create a transaction at a path not under a user's ID.
7. **Cross-User Read**: Attempt to list transactions of another user.
8. **PII Leak**: Attempt to read the entire `users` collection.
9. **Negative Values**: Set `total` to a negative number.
10. **Shadow Update**: Use `update` to change `userId` or `createdAt`.
11. **Excessive List Size**: Create a transaction with an items array of 10,000 items.
12. **Mismatched Server Time**: Set `createdAt` to a client-provided timestamp instead of `request.time`.

## 3. Test Runner Plan
We will implement `firestore.rules.test.ts` to verify these denials using the Firebase emulator or unit test suite if available, but for now we focus on the rules definition.
