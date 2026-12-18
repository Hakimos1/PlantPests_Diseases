"""Load all CSVs from backend/data into the database, in dependency order.

Run from the backend folder:  python -m etl.run_all
Safe to run more than once: existing rows are reused, not duplicated.
"""
from etl.load_combined_pods import load_pods
from etl.load_plants_csv import load_plants
from etl.measure_loader import load_measures
from etl.pod_links_loader import load_pod_links
from etl.symptoms_loader import load_symptoms

STEPS = [
    ("Plants", load_plants),
    ("Pests/diseases + host links", load_pods),
    ("Symptoms", load_symptoms),
    ("Measures", load_measures),
    ("Symptom/measure links", load_pod_links),
]

if __name__ == "__main__":
    for label, step in STEPS:
        print(f"-> {label}")
        step()
    print("Done.")
