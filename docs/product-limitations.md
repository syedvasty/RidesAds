# Product limitations and known risks

- Uber trip verification is mocked and approval-dependent; manual ride start remains a trust input.
- Android source is present, but local compilation requires Android Studio/JDK/SDK outside this workspace runtime.
- Web portals currently provide dashboard shells; full interactive route coverage and browser E2E tests remain incomplete.
- Upload URLs are development placeholders; production signing, scanning, transcoding, and moderation are not active.
- Redis/BullMQ background execution and WebSocket fan-out are architectural placeholders; validation currently runs synchronously.
- Email/push, Stripe, Stripe Connect, ACH, external ad networks, weather, maps, and error-monitoring providers are mocked or disabled.
- Fraud scores are heuristic and require human review. They are not proof of misconduct.
- Analytics are estimates and do not represent unique riders.
- Production privacy retention jobs, legal terms, tax reporting, KYC, accessibility audits, penetration testing, and operational runbooks require completion before launch.
