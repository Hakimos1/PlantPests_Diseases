# Spec: Extract symptoms and measures

## Goal
Read an open text about one pest or disease and return its symptoms and control measures as JSON for the `symptom` and `measure` tables.

## Input
- `eppo_code`, e.g. `VERTDA`
- `name` and `scientific_name` from the database
- `source_url`: the English Wikipedia article (found via Wikidata, EPPO code = P3031)
- `text`: the full article as plain text

No article = no extraction. The app only shows the EPPO link.

## Output
```json
{
  "symptoms": [
    {
      "description": "Leaves turn yellow and wilt",
      "location": "leaf",
      "appearance": "wilting",
      "color": "yellow",
      "evidence": "exact sentence from the text"
    }
  ],
  "measures": [
    {
      "title": "Crop rotation",
      "category": "cultural",
      "details": "Rotate with broccoli to reduce the fungus in the soil",
      "evidence": "exact sentence from the text"
    }
  ]
}
```

### Symptom
| Field | Required | Values |
|---|---|---|
| description | yes | short sentence, max 20 words |
| location | yes | `leaf`, `stem`, `fruit`, `flower`, `root`, `seed`, `whole_plant` |
| appearance | no | short word, e.g. `spots`, `wilting`, `holes`, `rot` |
| color | no | one color word, or `null` |
| evidence | yes | exact sentence from the text |

### Measure
| Field | Required | Values |
|---|---|---|
| title | yes | 2-5 words |
| category | yes | `prevention`, `cultural`, `biological`, `chemical`, `physical` |
| details | no | short sentence, max 30 words |
| evidence | yes | exact sentence from the text |

## Rules
1. Only use what is in the text. Never add own knowledge.
2. If the text has no symptoms or measures, return an empty list.
3. Unknown field = `null`. Do not guess.
4. Every item needs `evidence`. It must appear word for word in the text. If not, the item is dropped.
5. Write in your own short words, do not copy whole paragraphs (licence: CC BY-SA, we store the link).
6. Output in English.
7. Symptoms on plants only, not the look of the insect itself.

## Example
Text: "Verticillium dahliae causes leaves to curl and turn yellow. Rotating with broccoli has reduced the fungus in cauliflower fields."

```json
{
  "symptoms": [
    {"description": "Leaves curl and turn yellow", "location": "leaf", "appearance": "curling", "color": "yellow",
     "evidence": "Verticillium dahliae causes leaves to curl and turn yellow."}
  ],
  "measures": [
    {"title": "Crop rotation with broccoli", "category": "cultural", "details": "Rotate with broccoli to reduce the fungus in the soil", "evidence": "Rotating with broccoli has reduced the fungus in cauliflower fields."}
  ]
}
```

## Out of scope
- Texts other than Wikipedia (later)
- Filling gaps with the LLM (decided: never)
