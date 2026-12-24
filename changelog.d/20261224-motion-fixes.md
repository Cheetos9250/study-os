## 24 Dec 2026: motion fixes

- Folding or opening the menu no longer uses a view transition: it crashed WebKit in tests, and showed both menus at once. The new menu now pops in with plain CSS. The owner checked it on the iPad: no freeze.
- When the page changes, the old page stays until the new one is built (at most 0.7 s, then the loading logo), so the screen no longer blinks blank. Reduce Motion now also turns off the page slide.
- An open sidebar, the Search pill and the Account button stay still when the page changes.
- Practice: the pop, shake and rising explanation play only right after answering, not when you come back to the question.
- Lessons, Archive, My PDF sets and course pages stay hidden until the menu is built, so a slow load never shows a half-built page.
- My PDF sets and Home follow Reduce Motion when they scroll.
