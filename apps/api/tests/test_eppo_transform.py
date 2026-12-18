"""Tests for the EPPO transform rules. Pure functions, no network, no database."""

import pytest

from etl.eppo.transform import _clean, classify, pick_names


def taxonomy(kingdom, phylum=None, klass=None, family=None):
    ranks = [("Kingdom", kingdom), ("Phylum", phylum), ("Class", klass), ("Family", family)]
    return [{"type": t, "prefname": n} for t, n in ranks if n]


@pytest.mark.parametrize(
    ("tax", "expected"),
    [
        (taxonomy("Animalia", "Arthropoda", "Insecta"), ("pest", "insect")),
        (taxonomy("Animalia", "Arthropoda", "Arachnida"), ("pest", "mite")),
        (taxonomy("Animalia", "Nematoda", "Chromadorea"), ("pest", "nematode")),
        (taxonomy("Animalia", "Mollusca", "Gastropoda"), ("pest", "mollusc")),
        (taxonomy("Plantae", "Magnoliophyta"), ("pest", "parasitic plant")),
        (taxonomy("Fungi", "Ascomycota"), ("disease", "fungus")),
        (taxonomy("Chromista", "Oomycota", "Oomycetes"), ("disease", "oomycete")),
        (taxonomy("Bacteria", "Proteobacteria"), ("disease", "bacterium")),
        (taxonomy("Bacteria", "Tenericutes", "Mollicutes"), ("disease", "phytoplasma")),
        (taxonomy("Viruses and viroids", "Kitrinoviricota"), ("disease", "virus")),
        (taxonomy("Viruses and viroids", family="Pospiviroidae"), ("disease", "viroid")),
    ],
)
def test_classify(tax, expected):
    assert classify(tax) == expected


def test_classify_unknown_kingdom_fails_loudly():
    with pytest.raises(ValueError):
        classify(taxonomy("Martians"))


def test_pick_names_prefers_preferred_latin_and_first_common_names():
    names = [
        {"lang_iso": "la", "fullname": "Old synonym", "preferred": False},
        {"lang_iso": "la", "fullname": "Phytophthora infestans", "preferred": True},
        {"lang_iso": "en", "fullname": "late blight of potato", "preferred": False},
        {"lang_iso": "en", "fullname": "late blight of tomato", "preferred": False},
        {"lang_iso": "de", "fullname": "Braunfäule: Kartoffel", "preferred": False},
    ]
    assert pick_names(names, "fallback") == ("Late blight", "Braunfäule", "Phytophthora infestans")


def test_pick_names_falls_back_to_scientific_name():
    assert pick_names([], "Acleris nishidai") == ("Acleris nishidai", None, "Acleris nishidai")


@pytest.mark.parametrize(
    ("raw", "clean"),
    [
        ("fireblight", "Fireblight"),
        ("early blight of eggplant", "Early blight"),
        ("Feuerbrand: Obstgehölze", "Feuerbrand"),
        ("Giant African snail", "Giant African snail"),
        (None, None),
    ],
)
def test_clean(raw, clean):
    assert _clean(raw) == clean


def test_transform_refuses_without_raw_data(tmp_path):
    from etl.eppo.transform import transform

    with pytest.raises(RuntimeError, match="No raw EPPO data"):
        transform(tmp_path)
