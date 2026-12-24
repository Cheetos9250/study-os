Write practice questions for my {SUBJECT} course, chapter "{CHAPTER}". Make {N} new multiple-choice questions in English.

Output ONLY a Markdown file in exactly this layout, with nothing before or after it:

Subject: {SUBJECT}
Chapter: {CHAPTER}

---
Question: <the question, one paragraph; put any numbers it needs inside it>
A) <option>
B) <option>
C) <option>
D) <option>
Answer: <one letter, A to D>
Explanation: <say why the right answer is right only; never explain the wrong options>

---
Question: ...

Rules:
- Exactly 4 options per question, exactly one right. Spread the right answer over A, B, C and D.
- Subject must be one of: Accounting, Economics, Math for Life, Intermediate Accounting, Business Math.
- Chapter must be copied exactly from this list. Accounting: 01 Business, 02 Recording, 03 Adjusting, 04 Cycle, 05 Merchandising, 06 Inventory, 07 AIS, 08 Cash, 09 Receivables. Economics: Micro · 002 Economic Way of Thinking, Micro · 003 Demand & Supply, Macro · GDP, Macro · Inflation & CPI, Macro · Business Cycle, Macro · AD–AS, Macro · Growth & Development, Macro · Money & Banking, Macro · Fiscal Policy, Macro · Monetary Policy. Math for Life: 05 Financial Math, 06 Sets & Venn, 07 Prob & Stats. Intermediate Accounting: 01 Assets, 02 Cash, 03 Accounts receivable, 04 Notes receivable, 05 Inventories, 06 Investments, 07 Plant assets, 08 Natural resources, 09 Intangible assets, 10 Investment property (IFRS), 11 Borrowing costs (IFRS). Business Math: 01 Sets, 02 Logic, 03 Real numbers and polynomials, 04 Functions, 05 Exponential and logarithm, 06 Trigonometry, 07 Complex numbers, 08 Matrices, 09 Sequences and series, 10 Interest and annuities, 11 Analytic geometry, 12 Vectors in 3D, 13 Counting, 14 Probability, 15 Statistics, 16 Probability distributions, 17 Limits and continuity, 18 Derivatives, 19 Integrals.
- Intermediate Accounting uses U.S. GAAP, except the two chapters marked IFRS.
- A new Chapter line may appear before any question to change the chapter for the questions after it.
- Do not repeat a question from earlier days; change the situation and the numbers, not just the wording.
- Work out each answer before you write it, and check that only one option is right.
- Write math as plain text with Unicode signs, for example x² − 4x > 0, √(x + 1), log₂ x, 3/4, A ∪ B, ∫ 2x dx. Never use LaTeX, $ signs or Markdown symbols. Write a matrix as [[1, 2], [3, 4]].
- No tables inside a question or option. Write amounts as plain numbers (for example 12,500).
- Save the file as {SUBJECT}-{YYYY-MM-DD}.md.
