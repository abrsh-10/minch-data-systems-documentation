---
id: intro
title: Facilitator App — Introduction
sidebar_label: Introduction
sidebar_position: 1
---

# MINCH Data Systems — Facilitator App Documentation

> Mobile application for facilitators managing community self-help groups, members, and surveys on the WEEMA platform.

## Modules

| Module | Description | File |
|--------|-------------|------|
| Authentication | Login, password reset, OTP flow | [auth.md](./auth.md) |
| Home & Profile | Dashboard, profile management, logout | [home.md](./home.md) |
| Members | Member CRUD, filtering, image upload | [members.md](./members.md) |
| Self-Help Groups | SHG CRUD, GPS, location hierarchy | [self-help-groups.md](./self-help-groups.md) |
| Surveys | Survey submission, conditional logic, analytics | [surveys.md](./surveys.md) |

## Tech Stack

- **Framework:** Flutter 3.9+ / Dart
- **State Management:** GetX
- **HTTP Client:** Dio
- **Local Database:** Hive
- **Key-Value Cache:** GetStorage
- **Secure Storage:** flutter_secure_storage
- **Network Detection:** connectivity_plus
- **GPS:** geolocator
- **Image Picker:** image_picker
- **Fonts:** Urbanist (primary), Poppins (secondary)

## Architecture

The app follows **Clean Architecture** with three layers per feature:

```
feature/
├── domain/          # Entities, repository interfaces, use cases
├── data/            # Models, remote/local data sources, repository implementations
└── presentation/    # Pages, controllers (GetX), widgets, bindings
```

Global singletons registered at startup: `LocalStorage`, `SyncService`, `LocaleController`.
