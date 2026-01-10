# Usability Test Results – Plant Diagnosis App

## Test Summary
- **Date:** January 10, 2026
- **Testers:** 3 peers (diverse backgrounds)
- **Platform:** Desktop (Chrome, Safari, Firefox)

---

## Tester 1: (Software Engineer, 30)
**Background:** Full-stack developer, familiar with web apps
**Browser:** Chrome on MacBook

### Task Completion
| Task | Completed | Rating |
|------|-----------|--------|
| 1. Navigation | Yes | 5/5 |
| 2. Diagnosis | Yes | 5/5 |
| 3. Details Modal | Yes | 5/5 |

### Feedback
> "Well-structured app. The form flow is intuitive and the cascading filters (location, color, type) update based on plant selection - smart UX pattern."

> "The View Details modal is excellent. Score breakdown is transparent and the keyword highlighting in yellow is a clever touch. I can see exactly why a disease was suggested."

> "Good use of React portals for the modal - it properly overlays the entire viewport. ESC key to close works as expected."

### Bugs Found
- **Minor:** When clicking the "Find possible causes" button, the left form box extends vertically even though it has no additional content to display - just empty white space.

### Suggestions
- Consider adding keyboard navigation for the plant dropdown (arrow keys to navigate options)

---

## Tester 2: Jake (College Student, 21)
**Background:** Non-technical, uses apps daily
**Browser:** Safari on MacBook

### Task Completion
| Task | Completed | Rating |
|------|-----------|--------|
| 1. Navigation | Yes | 5/5 |
| 2. Diagnosis | Yes | 4/5 |
| 3. Details Modal | Yes | 4/5 |

### Feedback
> "Pretty easy to use. Found the diagnosis page right away from the home button. The plant icons in the dropdown are a nice touch."

> "Results were clear. I liked seeing the percentage match. The green and yellow colors make it easy to understand."

> "Modal was cool - showed me why my plant might have that disease. Clicking outside closed it which is what I expected."

### Bugs Found
- **Minor:** Submitted the form with nothing filled in and got weird 0% results. Expected some kind of "please fill something in" message.

### Suggestions
- Add a "Start over" or "Clear" button to reset the form
- Would be nice to save my previous searches

---

## Tester 3: Patricia (Retired Teacher, 62)
**Background:** Basic computer skills, uses email and Facebook
**Browser:** Firefox on MacBook

### Task Completion
| Task | Completed | Rating |
|------|-----------|--------|
| 1. Navigation | Yes | 4/5 |
| 2. Diagnosis | Yes | 4/5 |
| 3. Details Modal | Yes | 4/5 |

### Feedback
> "The website looks very professional and clean. I found my way to the plant diagnosis without trouble. The green colors are calming."

> "I was able to select my tomato plant and describe the brown spots I've been seeing. The results showed me it might be 'Blight' which sounds right from what I've read."

> "The detailed view was helpful. It showed me the typical symptoms and what treatments I could try. The information was easy to read."

### Bugs Found
- **None** – But found some areas confusing (see suggestions)

### Suggestions
- The scientific names are a bit intimidating (e.g., "Peronosporaceae"). Could you show "common name" more prominently?
- "Combo Bonus" in the score breakdown confused me - what does that mean?
- Would appreciate a print button to take the results to my local garden center

---

## Overall Ratings Summary

| Area | Marcus | Jake | Patricia | **Average** |
|------|--------|------|----------|-------------|
| Navigation | 5 | 5 | 4 | **4.7** |
| Diagnosis Form | 5 | 4 | 4 | **4.3** |
| Results Display | 5 | 5 | 4 | **4.7** |
| Details Modal | 5 | 4 | 4 | **4.3** |
| **Overall** | 5.0 | 4.5 | 4.0 | **4.5/5** |

---

## Bugs Summary

| ID | Severity | Description | Reporter |
|----|----------|-------------|----------|
| B1 | Low | Empty form submission shows 0% results instead of validation message | Jake |
| B2 | Low | Left form box extends unnecessarily when submitting, leaving empty space | Marcus |

---

## Improvement Backlog

### High Priority
1. **Empty State Handling** – Show "Please describe your symptoms or select filters" when submitting empty form
2. **Tooltip for "Combo Bonus"** – Add hover explanation for non-technical users

### Medium Priority
3. **Reset/Clear Button** – Allow users to quickly reset the form
4. **Keyboard Navigation** – Arrow keys for plant dropdown

### Low Priority (Nice-to-have)
5. **Print Button** – Export results for offline use
6. **Search History** – Save recent diagnoses for returning users
7. **Fix Form Box Sizing** – Prevent unnecessary vertical expansion

---

## Key Takeaways

### What Worked Well
- Clean UI with consistent colors
- Easy navigation
- Transparent scoring with keyword highlighting
- Modal closes correctly
- Plant icons in dropdown

### Areas for Improvement
- Empty form validation
- Explanations for technical terms
- Reset button, print option

---

## Recommended Next Steps

1. **Quick Win:** Add empty state message (30 min implementation)
2. **Quick Win:** Add tooltip for "Combo Bonus" (15 min)
3. **Medium effort:** Add Reset button to form (1 hour)

These changes would address feedback from all three user personas and demonstrate continuous improvement based on user testing.
