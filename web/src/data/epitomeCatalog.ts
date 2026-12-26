// Auto-synced complete Epitome Anatomica R8 educational dataset
// 6 Regio · 199 Entri Tulang · 69 Penanda Kompleks Bahu Kanan · 3 Faset Tuberculum majus · 8 Kasus Klinis · 16 Rujukan Ilmiah

export interface EpitomeRegion {
  index: number;
  slug: string;
  name: string;
  latinName: string;
  boneCount: number;
}

export interface EpitomeBone {
  id: string; // FMA ID
  r: number; // region index 0..5
  g: string; // subgroup e.g. Neurokranium, Wajah, Rusuk
  en: string;
  name: string; // Terminologia Anatomica (Latin)
  label: string; // Nama Indonesia
  side: '' | 'Kanan' | 'Kiri';
  hint: string;
  nodes: string[]; // exact node names in skeleton.glb
}

export type ShoulderBoneKey = 'S' | 'C' | 'H';

export interface ShoulderLandmark {
  globalIndex: number; // 0..68 (0..26 Scapula, 27..41 Clavicula, 42..68 Humerus)
  bone: ShoulderBoneKey;
  uid: string;
  ta: string;
  group: number;
  groupName: string;
  name: string;
  alias: string;
  note: string;
  synonyms: string[];
  normPos: [number, number, number]; // normalized [0..1] inside bone's 3D Box3
  yaw: number; // degrees
  pitch: number; // degrees
}

export interface HumerusFacet {
  index: number;
  ta: string;
  name: string;
  alias: string;
  caption: string;
  note: string;
  normPos: [number, number, number];
  yaw: number;
  pitch: number;
}

export interface EpitomeClinicalCase {
  id: string;
  i: number; // globalIndex into EPITOME_SHOULDER_69
  level: string;
  stem: string;
  lead: string;
  reason: string;
  other: Record<string, string>; // globalIndex -> distractor explanation
  refs: string[];
}

export interface EpitomeReference {
  title: string;
  url: string;
}

export interface TeachingMusclePath {
  muscle: string;
  originIndex: number;
  insertionIndex: number;
  facetIndex?: number;
}

export const EPITOME_REGIONS: EpitomeRegion[] = [
  {
    "index": 0,
    "slug": "kepala-leher",
    "name": "Kepala dan leher",
    "latinName": "Caput et collum",
    "boneCount": 23
  },
  {
    "index": 1,
    "slug": "toraks",
    "name": "Toraks",
    "latinName": "Thorax",
    "boneCount": 25
  },
  {
    "index": 2,
    "slug": "tulang-belakang",
    "name": "Tulang belakang",
    "latinName": "Columna vertebralis",
    "boneCount": 25
  },
  {
    "index": 3,
    "slug": "ekstremitas-atas",
    "name": "Ekstremitas atas",
    "latinName": "Membrum superius",
    "boneCount": 64
  },
  {
    "index": 4,
    "slug": "panggul",
    "name": "Panggul",
    "latinName": "Pelvis",
    "boneCount": 2
  },
  {
    "index": 5,
    "slug": "ekstremitas-bawah",
    "name": "Ekstremitas bawah",
    "latinName": "Membrum inferius",
    "boneCount": 60
  }
];

export const EPITOME_BONES: EpitomeBone[] = [
  {
    "id": "FMA52734",
    "r": 0,
    "g": "Neurokranium",
    "en": "frontal bone",
    "name": "Os frontale",
    "label": "Tulang dahi",
    "side": "",
    "hint": "",
    "nodes": [
      "frontal-bone"
    ]
  },
  {
    "id": "FMA52788",
    "r": 0,
    "g": "Neurokranium",
    "en": "right parietal bone",
    "name": "Os parietale",
    "label": "Tulang ubun-ubun",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-parietal-bone"
    ]
  },
  {
    "id": "FMA52789",
    "r": 0,
    "g": "Neurokranium",
    "en": "left parietal bone",
    "name": "Os parietale",
    "label": "Tulang ubun-ubun",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-parietal-bone"
    ]
  },
  {
    "id": "FMA52738",
    "r": 0,
    "g": "Neurokranium",
    "en": "right temporal bone",
    "name": "Os temporale",
    "label": "Tulang pelipis",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-temporal-bone"
    ]
  },
  {
    "id": "FMA52739",
    "r": 0,
    "g": "Neurokranium",
    "en": "left temporal bone",
    "name": "Os temporale",
    "label": "Tulang pelipis",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-temporal-bone"
    ]
  },
  {
    "id": "FMA52735",
    "r": 0,
    "g": "Neurokranium",
    "en": "occipital bone",
    "name": "Os occipitale",
    "label": "Tulang belakang kepala",
    "side": "",
    "hint": "",
    "nodes": [
      "occipital-bone"
    ]
  },
  {
    "id": "FMA52736",
    "r": 0,
    "g": "Neurokranium",
    "en": "sphenoid bone",
    "name": "Os sphenoidale",
    "label": "Tulang baji",
    "side": "",
    "hint": "",
    "nodes": [
      "sphenoid-bone"
    ]
  },
  {
    "id": "FMA52740",
    "r": 0,
    "g": "Neurokranium",
    "en": "ethmoid",
    "name": "Os ethmoidale",
    "label": "Tulang tapis",
    "side": "",
    "hint": "",
    "nodes": [
      "ethmoid-bone"
    ]
  },
  {
    "id": "FMA52748",
    "r": 0,
    "g": "Wajah",
    "en": "mandible",
    "name": "Mandibula",
    "label": "Rahang bawah",
    "side": "",
    "hint": "",
    "nodes": [
      "mandible"
    ]
  },
  {
    "id": "FMA53649",
    "r": 0,
    "g": "Wajah",
    "en": "right maxilla",
    "name": "Maxilla",
    "label": "Rahang atas",
    "side": "Kanan",
    "hint": "maksila",
    "nodes": [
      "right-maxilla"
    ]
  },
  {
    "id": "FMA53650",
    "r": 0,
    "g": "Wajah",
    "en": "left maxilla",
    "name": "Maxilla",
    "label": "Rahang atas",
    "side": "Kiri",
    "hint": "maksila",
    "nodes": [
      "left-maxilla"
    ]
  },
  {
    "id": "FMA52892",
    "r": 0,
    "g": "Wajah",
    "en": "right zygomatic bone",
    "name": "Os zygomaticum",
    "label": "Tulang pipi",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-zygomatic-bone"
    ]
  },
  {
    "id": "FMA52893",
    "r": 0,
    "g": "Wajah",
    "en": "left zygomatic bone",
    "name": "Os zygomaticum",
    "label": "Tulang pipi",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-zygomatic-bone"
    ]
  },
  {
    "id": "FMA53647",
    "r": 0,
    "g": "Wajah",
    "en": "right nasal bone",
    "name": "Os nasale",
    "label": "Tulang hidung",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-nasal-bone"
    ]
  },
  {
    "id": "FMA53648",
    "r": 0,
    "g": "Wajah",
    "en": "left nasal bone",
    "name": "Os nasale",
    "label": "Tulang hidung",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-nasal-bone"
    ]
  },
  {
    "id": "FMA53655",
    "r": 0,
    "g": "Wajah",
    "en": "right palatine bone",
    "name": "Os palatinum",
    "label": "Tulang langit-langit",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-palatine-bone"
    ]
  },
  {
    "id": "FMA53656",
    "r": 0,
    "g": "Wajah",
    "en": "left palatine bone",
    "name": "Os palatinum",
    "label": "Tulang langit-langit",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-palatine-bone"
    ]
  },
  {
    "id": "FMA53645",
    "r": 0,
    "g": "Wajah",
    "en": "right lacrimal bone",
    "name": "Os lacrimale",
    "label": "Tulang air mata",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-lacrimal-bone"
    ]
  },
  {
    "id": "FMA53646",
    "r": 0,
    "g": "Wajah",
    "en": "left lacrimal bone",
    "name": "Os lacrimale",
    "label": "Tulang air mata",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-lacrimal-bone"
    ]
  },
  {
    "id": "FMA54737",
    "r": 0,
    "g": "Wajah",
    "en": "right inferior nasal concha",
    "name": "Concha nasalis inferior",
    "label": "Konka hidung bawah",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-inferior-nasal-concha"
    ]
  },
  {
    "id": "FMA54738",
    "r": 0,
    "g": "Wajah",
    "en": "left inferior nasal concha",
    "name": "Concha nasalis inferior",
    "label": "Konka hidung bawah",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-inferior-nasal-concha"
    ]
  },
  {
    "id": "FMA9710",
    "r": 0,
    "g": "Wajah",
    "en": "vomer",
    "name": "Vomer",
    "label": "Tulang sekat hidung",
    "side": "",
    "hint": "",
    "nodes": [
      "vomer"
    ]
  },
  {
    "id": "FMA52749",
    "r": 0,
    "g": "Leher",
    "en": "hyoid bone",
    "name": "Os hyoideum",
    "label": "Tulang lidah",
    "side": "",
    "hint": "hioid",
    "nodes": [
      "hyoid-bone"
    ]
  },
  {
    "id": "FMA7485",
    "r": 1,
    "g": "Dada",
    "en": "sternum",
    "name": "Sternum",
    "label": "Tulang dada",
    "side": "",
    "hint": "manubrium corpus sterni xiphoideus",
    "nodes": [
      "manubrium-of-sternum",
      "body-of-sternum",
      "xiphoid-process"
    ]
  },
  {
    "id": "FMA7857",
    "r": 1,
    "g": "Rusuk",
    "en": "right first rib",
    "name": "Costa I",
    "label": "Tulang rusuk 1",
    "side": "Kanan",
    "hint": "iga 1",
    "nodes": [
      "right-first-rib"
    ]
  },
  {
    "id": "FMA7987",
    "r": 1,
    "g": "Rusuk",
    "en": "left first rib",
    "name": "Costa I",
    "label": "Tulang rusuk 1",
    "side": "Kiri",
    "hint": "iga 1",
    "nodes": [
      "left-first-rib"
    ]
  },
  {
    "id": "FMA7882",
    "r": 1,
    "g": "Rusuk",
    "en": "right second rib",
    "name": "Costa II",
    "label": "Tulang rusuk 2",
    "side": "Kanan",
    "hint": "iga 2",
    "nodes": [
      "right-second-rib"
    ]
  },
  {
    "id": "FMA8012",
    "r": 1,
    "g": "Rusuk",
    "en": "left second rib",
    "name": "Costa II",
    "label": "Tulang rusuk 2",
    "side": "Kiri",
    "hint": "iga 2",
    "nodes": [
      "left-second-rib"
    ]
  },
  {
    "id": "FMA7909",
    "r": 1,
    "g": "Rusuk",
    "en": "right third rib",
    "name": "Costa III",
    "label": "Tulang rusuk 3",
    "side": "Kanan",
    "hint": "iga 3",
    "nodes": [
      "right-third-rib"
    ]
  },
  {
    "id": "FMA8039",
    "r": 1,
    "g": "Rusuk",
    "en": "left third rib",
    "name": "Costa III",
    "label": "Tulang rusuk 3",
    "side": "Kiri",
    "hint": "iga 3",
    "nodes": [
      "left-third-rib"
    ]
  },
  {
    "id": "FMA7957",
    "r": 1,
    "g": "Rusuk",
    "en": "right fourth rib",
    "name": "Costa IV",
    "label": "Tulang rusuk 4",
    "side": "Kanan",
    "hint": "iga 4",
    "nodes": [
      "right-fourth-rib"
    ]
  },
  {
    "id": "FMA8148",
    "r": 1,
    "g": "Rusuk",
    "en": "left fourth rib",
    "name": "Costa IV",
    "label": "Tulang rusuk 4",
    "side": "Kiri",
    "hint": "iga 4",
    "nodes": [
      "left-fourth-rib"
    ]
  },
  {
    "id": "FMA8066",
    "r": 1,
    "g": "Rusuk",
    "en": "right fifth rib",
    "name": "Costa V",
    "label": "Tulang rusuk 5",
    "side": "Kanan",
    "hint": "iga 5",
    "nodes": [
      "right-fifth-rib"
    ]
  },
  {
    "id": "FMA8093",
    "r": 1,
    "g": "Rusuk",
    "en": "left fifth rib",
    "name": "Costa V",
    "label": "Tulang rusuk 5",
    "side": "Kiri",
    "hint": "iga 5",
    "nodes": [
      "left-fifth-rib"
    ]
  },
  {
    "id": "FMA8175",
    "r": 1,
    "g": "Rusuk",
    "en": "right sixth rib",
    "name": "Costa VI",
    "label": "Tulang rusuk 6",
    "side": "Kanan",
    "hint": "iga 6",
    "nodes": [
      "right-sixth-rib"
    ]
  },
  {
    "id": "FMA8202",
    "r": 1,
    "g": "Rusuk",
    "en": "left sixth rib",
    "name": "Costa VI",
    "label": "Tulang rusuk 6",
    "side": "Kiri",
    "hint": "iga 6",
    "nodes": [
      "left-sixth-rib"
    ]
  },
  {
    "id": "FMA8229",
    "r": 1,
    "g": "Rusuk",
    "en": "right seventh rib",
    "name": "Costa VII",
    "label": "Tulang rusuk 7",
    "side": "Kanan",
    "hint": "iga 7",
    "nodes": [
      "right-seventh-rib"
    ]
  },
  {
    "id": "FMA8256",
    "r": 1,
    "g": "Rusuk",
    "en": "left seventh rib",
    "name": "Costa VII",
    "label": "Tulang rusuk 7",
    "side": "Kiri",
    "hint": "iga 7",
    "nodes": [
      "left-seventh-rib"
    ]
  },
  {
    "id": "FMA8283",
    "r": 1,
    "g": "Rusuk",
    "en": "right eighth rib",
    "name": "Costa VIII",
    "label": "Tulang rusuk 8",
    "side": "Kanan",
    "hint": "iga 8",
    "nodes": [
      "right-eighth-rib"
    ]
  },
  {
    "id": "FMA8310",
    "r": 1,
    "g": "Rusuk",
    "en": "left eighth rib",
    "name": "Costa VIII",
    "label": "Tulang rusuk 8",
    "side": "Kiri",
    "hint": "iga 8",
    "nodes": [
      "left-eighth-rib"
    ]
  },
  {
    "id": "FMA8364",
    "r": 1,
    "g": "Rusuk",
    "en": "right ninth rib",
    "name": "Costa IX",
    "label": "Tulang rusuk 9",
    "side": "Kanan",
    "hint": "iga 9",
    "nodes": [
      "right-ninth-rib"
    ]
  },
  {
    "id": "FMA8391",
    "r": 1,
    "g": "Rusuk",
    "en": "left ninth rib",
    "name": "Costa IX",
    "label": "Tulang rusuk 9",
    "side": "Kiri",
    "hint": "iga 9",
    "nodes": [
      "left-ninth-rib"
    ]
  },
  {
    "id": "FMA8445",
    "r": 1,
    "g": "Rusuk",
    "en": "right tenth rib",
    "name": "Costa X",
    "label": "Tulang rusuk 10",
    "side": "Kanan",
    "hint": "iga 10",
    "nodes": [
      "right-tenth-rib"
    ]
  },
  {
    "id": "FMA8472",
    "r": 1,
    "g": "Rusuk",
    "en": "left tenth rib",
    "name": "Costa X",
    "label": "Tulang rusuk 10",
    "side": "Kiri",
    "hint": "iga 10",
    "nodes": [
      "left-tenth-rib"
    ]
  },
  {
    "id": "FMA8531",
    "r": 1,
    "g": "Rusuk",
    "en": "right eleventh rib",
    "name": "Costa XI",
    "label": "Tulang rusuk 11",
    "side": "Kanan",
    "hint": "iga 11",
    "nodes": [
      "right-eleventh-rib"
    ]
  },
  {
    "id": "FMA8532",
    "r": 1,
    "g": "Rusuk",
    "en": "left eleventh rib",
    "name": "Costa XI",
    "label": "Tulang rusuk 11",
    "side": "Kiri",
    "hint": "iga 11",
    "nodes": [
      "left-eleventh-rib"
    ]
  },
  {
    "id": "FMA8533",
    "r": 1,
    "g": "Rusuk",
    "en": "right twelfth rib",
    "name": "Costa XII",
    "label": "Tulang rusuk 12",
    "side": "Kanan",
    "hint": "iga 12",
    "nodes": [
      "right-twelfth-rib"
    ]
  },
  {
    "id": "FMA8534",
    "r": 1,
    "g": "Rusuk",
    "en": "left twelfth rib",
    "name": "Costa XII",
    "label": "Tulang rusuk 12",
    "side": "Kiri",
    "hint": "iga 12",
    "nodes": [
      "left-twelfth-rib"
    ]
  },
  {
    "id": "FMA12519",
    "r": 2,
    "g": "Servikal",
    "en": "atlas",
    "name": "Atlas · C1",
    "label": "Leher 1",
    "side": "",
    "hint": "vertebra cervicalis C1 ruas 1",
    "nodes": [
      "atlas-c1"
    ]
  },
  {
    "id": "FMA12520",
    "r": 2,
    "g": "Servikal",
    "en": "axis",
    "name": "Axis · C2",
    "label": "Leher 2",
    "side": "",
    "hint": "vertebra cervicalis C2 ruas 2",
    "nodes": [
      "axis-c2"
    ]
  },
  {
    "id": "FMA12521",
    "r": 2,
    "g": "Servikal",
    "en": "third cervical vertebra",
    "name": "Vertebra cervicalis III · C3",
    "label": "Leher 3",
    "side": "",
    "hint": "vertebra cervicalis C3 ruas 3",
    "nodes": [
      "third-cervical-vertebra-c3"
    ]
  },
  {
    "id": "FMA12522",
    "r": 2,
    "g": "Servikal",
    "en": "fourth cervical vertebra",
    "name": "Vertebra cervicalis IV · C4",
    "label": "Leher 4",
    "side": "",
    "hint": "vertebra cervicalis C4 ruas 4",
    "nodes": [
      "fourth-cervical-vertebra-c4"
    ]
  },
  {
    "id": "FMA12523",
    "r": 2,
    "g": "Servikal",
    "en": "fifth cervical vertebra",
    "name": "Vertebra cervicalis V · C5",
    "label": "Leher 5",
    "side": "",
    "hint": "vertebra cervicalis C5 ruas 5",
    "nodes": [
      "fifth-cervical-vertebra-c5"
    ]
  },
  {
    "id": "FMA12524",
    "r": 2,
    "g": "Servikal",
    "en": "sixth cervical vertebra",
    "name": "Vertebra cervicalis VI · C6",
    "label": "Leher 6",
    "side": "",
    "hint": "vertebra cervicalis C6 ruas 6",
    "nodes": [
      "sixth-cervical-vertebra-c6"
    ]
  },
  {
    "id": "FMA12525",
    "r": 2,
    "g": "Servikal",
    "en": "seventh cervical vertebra",
    "name": "Vertebra cervicalis VII · C7",
    "label": "Leher 7",
    "side": "",
    "hint": "vertebra cervicalis C7 ruas 7",
    "nodes": [
      "seventh-cervical-vertebra-c7"
    ]
  },
  {
    "id": "FMA9165",
    "r": 2,
    "g": "Torakal",
    "en": "first thoracic vertebra",
    "name": "Vertebra thoracica I · T1",
    "label": "Punggung 1",
    "side": "",
    "hint": "vertebra thoracica T1 ruas 1",
    "nodes": [
      "first-thoracic-vertebra-t1"
    ]
  },
  {
    "id": "FMA9187",
    "r": 2,
    "g": "Torakal",
    "en": "second thoracic vertebra",
    "name": "Vertebra thoracica II · T2",
    "label": "Punggung 2",
    "side": "",
    "hint": "vertebra thoracica T2 ruas 2",
    "nodes": [
      "second-thoracic-vertebra-t2"
    ]
  },
  {
    "id": "FMA9209",
    "r": 2,
    "g": "Torakal",
    "en": "third thoracic vertebra",
    "name": "Vertebra thoracica III · T3",
    "label": "Punggung 3",
    "side": "",
    "hint": "vertebra thoracica T3 ruas 3",
    "nodes": [
      "third-thoracic-vertebra-t3"
    ]
  },
  {
    "id": "FMA9248",
    "r": 2,
    "g": "Torakal",
    "en": "fourth thoracic vertebra",
    "name": "Vertebra thoracica IV · T4",
    "label": "Punggung 4",
    "side": "",
    "hint": "vertebra thoracica T4 ruas 4",
    "nodes": [
      "fourth-thoracic-vertebra-t4"
    ]
  },
  {
    "id": "FMA9922",
    "r": 2,
    "g": "Torakal",
    "en": "fifth thoracic vertebra",
    "name": "Vertebra thoracica V · T5",
    "label": "Punggung 5",
    "side": "",
    "hint": "vertebra thoracica T5 ruas 5",
    "nodes": [
      "fifth-thoracic-vertebra-t5"
    ]
  },
  {
    "id": "FMA9945",
    "r": 2,
    "g": "Torakal",
    "en": "sixth thoracic vertebra",
    "name": "Vertebra thoracica VI · T6",
    "label": "Punggung 6",
    "side": "",
    "hint": "vertebra thoracica T6 ruas 6",
    "nodes": [
      "sixth-thoracic-vertebra-t6"
    ]
  },
  {
    "id": "FMA9968",
    "r": 2,
    "g": "Torakal",
    "en": "seventh thoracic vertebra",
    "name": "Vertebra thoracica VII · T7",
    "label": "Punggung 7",
    "side": "",
    "hint": "vertebra thoracica T7 ruas 7",
    "nodes": [
      "seventh-thoracic-vertebra-t7"
    ]
  },
  {
    "id": "FMA9991",
    "r": 2,
    "g": "Torakal",
    "en": "eighth thoracic vertebra",
    "name": "Vertebra thoracica VIII · T8",
    "label": "Punggung 8",
    "side": "",
    "hint": "vertebra thoracica T8 ruas 8",
    "nodes": [
      "eighth-thoracic-vertebra-t8"
    ]
  },
  {
    "id": "FMA10014",
    "r": 2,
    "g": "Torakal",
    "en": "ninth thoracic vertebra",
    "name": "Vertebra thoracica IX · T9",
    "label": "Punggung 9",
    "side": "",
    "hint": "vertebra thoracica T9 ruas 9",
    "nodes": [
      "ninth-thoracic-vertebra-t9"
    ]
  },
  {
    "id": "FMA10037",
    "r": 2,
    "g": "Torakal",
    "en": "tenth thoracic vertebra",
    "name": "Vertebra thoracica X · T10",
    "label": "Punggung 10",
    "side": "",
    "hint": "vertebra thoracica T10 ruas 10",
    "nodes": [
      "tenth-thoracic-vertebra-t10"
    ]
  },
  {
    "id": "FMA10059",
    "r": 2,
    "g": "Torakal",
    "en": "eleventh thoracic vertebra",
    "name": "Vertebra thoracica XI · T11",
    "label": "Punggung 11",
    "side": "",
    "hint": "vertebra thoracica T11 ruas 11",
    "nodes": [
      "eleventh-thoracic-vertebra-t11"
    ]
  },
  {
    "id": "FMA10081",
    "r": 2,
    "g": "Torakal",
    "en": "twelfth thoracic vertebra",
    "name": "Vertebra thoracica XII · T12",
    "label": "Punggung 12",
    "side": "",
    "hint": "vertebra thoracica T12 ruas 12",
    "nodes": [
      "twelfth-thoracic-vertebra-t12"
    ]
  },
  {
    "id": "FMA13072",
    "r": 2,
    "g": "Lumbal",
    "en": "first lumbar vertebra",
    "name": "Vertebra lumbalis I · L1",
    "label": "Pinggang 1",
    "side": "",
    "hint": "vertebra lumbalis L1 ruas 1",
    "nodes": [
      "first-lumbar-vertebra-l1"
    ]
  },
  {
    "id": "FMA13073",
    "r": 2,
    "g": "Lumbal",
    "en": "second lumbar vertebra",
    "name": "Vertebra lumbalis II · L2",
    "label": "Pinggang 2",
    "side": "",
    "hint": "vertebra lumbalis L2 ruas 2",
    "nodes": [
      "second-lumbar-vertebra-l2"
    ]
  },
  {
    "id": "FMA13074",
    "r": 2,
    "g": "Lumbal",
    "en": "third lumbar vertebra",
    "name": "Vertebra lumbalis III · L3",
    "label": "Pinggang 3",
    "side": "",
    "hint": "vertebra lumbalis L3 ruas 3",
    "nodes": [
      "third-lumbar-vertebra-l3"
    ]
  },
  {
    "id": "FMA13075",
    "r": 2,
    "g": "Lumbal",
    "en": "fourth lumbar vertebra",
    "name": "Vertebra lumbalis IV · L4",
    "label": "Pinggang 4",
    "side": "",
    "hint": "vertebra lumbalis L4 ruas 4",
    "nodes": [
      "fourth-lumbar-vertebra-l4"
    ]
  },
  {
    "id": "FMA13076",
    "r": 2,
    "g": "Lumbal",
    "en": "fifth lumbar vertebra",
    "name": "Vertebra lumbalis V · L5",
    "label": "Pinggang 5",
    "side": "",
    "hint": "vertebra lumbalis L5 ruas 5",
    "nodes": [
      "fifth-lumbar-vertebra-l5"
    ]
  },
  {
    "id": "FMA16202",
    "r": 2,
    "g": "Sakral",
    "en": "sacrum",
    "name": "Os sacrum",
    "label": "Tulang kelangkang",
    "side": "",
    "hint": "sakrum",
    "nodes": [
      "sacrum"
    ]
  },
  {
    "id": "FMA13395",
    "r": 3,
    "g": "Gelang bahu",
    "en": "right scapula",
    "name": "Scapula",
    "label": "Tulang belikat",
    "side": "Kanan",
    "hint": "skapula",
    "nodes": [
      "right-scapula"
    ]
  },
  {
    "id": "FMA13396",
    "r": 3,
    "g": "Gelang bahu",
    "en": "left scapula",
    "name": "Scapula",
    "label": "Tulang belikat",
    "side": "Kiri",
    "hint": "skapula",
    "nodes": [
      "left-scapula"
    ]
  },
  {
    "id": "FMA13322",
    "r": 3,
    "g": "Gelang bahu",
    "en": "right clavicle",
    "name": "Clavicula",
    "label": "Tulang selangka",
    "side": "Kanan",
    "hint": "klavikula",
    "nodes": [
      "right-clavicle"
    ]
  },
  {
    "id": "FMA13323",
    "r": 3,
    "g": "Gelang bahu",
    "en": "left clavicle",
    "name": "Clavicula",
    "label": "Tulang selangka",
    "side": "Kiri",
    "hint": "klavikula",
    "nodes": [
      "left-clavicle"
    ]
  },
  {
    "id": "FMA23130",
    "r": 3,
    "g": "Lengan atas",
    "en": "right humerus",
    "name": "Humerus",
    "label": "Tulang lengan atas",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-humerus"
    ]
  },
  {
    "id": "FMA23131",
    "r": 3,
    "g": "Lengan atas",
    "en": "left humerus",
    "name": "Humerus",
    "label": "Tulang lengan atas",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-humerus"
    ]
  },
  {
    "id": "FMA23464",
    "r": 3,
    "g": "Lengan bawah",
    "en": "right radius",
    "name": "Radius",
    "label": "Tulang pengumpil",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-radius"
    ]
  },
  {
    "id": "FMA23465",
    "r": 3,
    "g": "Lengan bawah",
    "en": "left radius",
    "name": "Radius",
    "label": "Tulang pengumpil",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-radius"
    ]
  },
  {
    "id": "FMA23467",
    "r": 3,
    "g": "Lengan bawah",
    "en": "right ulna",
    "name": "Ulna",
    "label": "Tulang hasta",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-ulna"
    ]
  },
  {
    "id": "FMA23468",
    "r": 3,
    "g": "Lengan bawah",
    "en": "left ulna",
    "name": "Ulna",
    "label": "Tulang hasta",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-ulna"
    ]
  },
  {
    "id": "FMA24435",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "right scaphoid",
    "name": "Os scaphoideum",
    "label": "Skafoid",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-scaphoid"
    ]
  },
  {
    "id": "FMA24436",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "left scaphoid",
    "name": "Os scaphoideum",
    "label": "Skafoid",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-scaphoid"
    ]
  },
  {
    "id": "FMA24437",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "right lunate",
    "name": "Os lunatum",
    "label": "Lunatum",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-lunate"
    ]
  },
  {
    "id": "FMA24438",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "left lunate",
    "name": "Os lunatum",
    "label": "Lunatum",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-lunate"
    ]
  },
  {
    "id": "FMA24439",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "right triquetral",
    "name": "Os triquetrum",
    "label": "Trikuetrum",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-triquetral"
    ]
  },
  {
    "id": "FMA24440",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "left triquetral",
    "name": "Os triquetrum",
    "label": "Trikuetrum",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-triquetral"
    ]
  },
  {
    "id": "FMA24441",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "right pisiform",
    "name": "Os pisiforme",
    "label": "Pisiform",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-pisiform"
    ]
  },
  {
    "id": "FMA24442",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "left pisiform",
    "name": "Os pisiforme",
    "label": "Pisiform",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-pisiform"
    ]
  },
  {
    "id": "FMA24443",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "right trapezium",
    "name": "Os trapezium",
    "label": "Trapezium",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-trapezium"
    ]
  },
  {
    "id": "FMA24444",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "left trapezium",
    "name": "Os trapezium",
    "label": "Trapezium",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-trapezium"
    ]
  },
  {
    "id": "FMA23725",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "right trapezoid",
    "name": "Os trapezoideum",
    "label": "Trapezoid",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-trapezoid"
    ]
  },
  {
    "id": "FMA24445",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "left trapezoid",
    "name": "Os trapezoideum",
    "label": "Trapezoid",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-trapezoid"
    ]
  },
  {
    "id": "FMA24446",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "right capitate",
    "name": "Os capitatum",
    "label": "Kapitatum",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-capitate"
    ]
  },
  {
    "id": "FMA24447",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "left capitate",
    "name": "Os capitatum",
    "label": "Kapitatum",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-capitate"
    ]
  },
  {
    "id": "FMA24448",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "right hamate",
    "name": "Os hamatum",
    "label": "Hamatum",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-hamate"
    ]
  },
  {
    "id": "FMA24449",
    "r": 3,
    "g": "Pergelangan tangan",
    "en": "left hamate",
    "name": "Os hamatum",
    "label": "Hamatum",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-hamate"
    ]
  },
  {
    "id": "FMA24464",
    "r": 3,
    "g": "Telapak tangan",
    "en": "right first metacarpal bone",
    "name": "Os metacarpale I",
    "label": "Telapak tangan 1",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-first-metacarpal-bone"
    ]
  },
  {
    "id": "FMA24465",
    "r": 3,
    "g": "Telapak tangan",
    "en": "left first metacarpal bone",
    "name": "Os metacarpale I",
    "label": "Telapak tangan 1",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-first-metacarpal-bone"
    ]
  },
  {
    "id": "FMA24466",
    "r": 3,
    "g": "Telapak tangan",
    "en": "right second metacarpal bone",
    "name": "Os metacarpale II",
    "label": "Telapak tangan 2",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-second-metacarpal-bone"
    ]
  },
  {
    "id": "FMA24467",
    "r": 3,
    "g": "Telapak tangan",
    "en": "left second metacarpal bone",
    "name": "Os metacarpale II",
    "label": "Telapak tangan 2",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-second-metacarpal-bone"
    ]
  },
  {
    "id": "FMA24468",
    "r": 3,
    "g": "Telapak tangan",
    "en": "right third metacarpal bone",
    "name": "Os metacarpale III",
    "label": "Telapak tangan 3",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-third-metacarpal-bone"
    ]
  },
  {
    "id": "FMA24469",
    "r": 3,
    "g": "Telapak tangan",
    "en": "left third metacarpal bone",
    "name": "Os metacarpale III",
    "label": "Telapak tangan 3",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-third-metacarpal-bone"
    ]
  },
  {
    "id": "FMA24470",
    "r": 3,
    "g": "Telapak tangan",
    "en": "right fourth metacarpal bone",
    "name": "Os metacarpale IV",
    "label": "Telapak tangan 4",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-fourth-metacarpal-bone"
    ]
  },
  {
    "id": "FMA24471",
    "r": 3,
    "g": "Telapak tangan",
    "en": "left fourth metacarpal bone",
    "name": "Os metacarpale IV",
    "label": "Telapak tangan 4",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-fourth-metacarpal-bone"
    ]
  },
  {
    "id": "FMA24472",
    "r": 3,
    "g": "Telapak tangan",
    "en": "right fifth metacarpal bone",
    "name": "Os metacarpale V",
    "label": "Telapak tangan 5",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-fifth-metacarpal-bone"
    ]
  },
  {
    "id": "FMA24473",
    "r": 3,
    "g": "Telapak tangan",
    "en": "left fifth metacarpal bone",
    "name": "Os metacarpale V",
    "label": "Telapak tangan 5",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-fifth-metacarpal-bone"
    ]
  },
  {
    "id": "FMA24450",
    "r": 3,
    "g": "Jari tangan",
    "en": "proximal phalanx of right thumb",
    "name": "Phalanx proximalis manus I",
    "label": "Ibu jari · pangkal",
    "side": "Kanan",
    "hint": "falang pollex jempol",
    "nodes": [
      "right-thumb-proximal-phalanx"
    ]
  },
  {
    "id": "FMA65470",
    "r": 3,
    "g": "Jari tangan",
    "en": "proximal phalanx of left thumb",
    "name": "Phalanx proximalis manus I",
    "label": "Ibu jari · pangkal",
    "side": "Kiri",
    "hint": "falang pollex jempol",
    "nodes": [
      "left-thumb-proximal-phalanx"
    ]
  },
  {
    "id": "FMA24459",
    "r": 3,
    "g": "Jari tangan",
    "en": "distal phalanx of right thumb",
    "name": "Phalanx distalis manus I",
    "label": "Ibu jari · ujung",
    "side": "Kanan",
    "hint": "falang pollex jempol",
    "nodes": [
      "right-thumb-distal-phalanx"
    ]
  },
  {
    "id": "FMA23951",
    "r": 3,
    "g": "Jari tangan",
    "en": "distal phalanx of left thumb",
    "name": "Phalanx distalis manus I",
    "label": "Ibu jari · ujung",
    "side": "Kiri",
    "hint": "falang pollex jempol",
    "nodes": [
      "left-thumb-distal-phalanx"
    ]
  },
  {
    "id": "FMA24451",
    "r": 3,
    "g": "Jari tangan",
    "en": "proximal phalanx of right index finger",
    "name": "Phalanx proximalis manus II",
    "label": "Telunjuk · pangkal",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-index-finger-proximal-phalanx"
    ]
  },
  {
    "id": "FMA71915",
    "r": 3,
    "g": "Jari tangan",
    "en": "proximal phalanx of left index finger",
    "name": "Phalanx proximalis manus II",
    "label": "Telunjuk · pangkal",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-index-finger-proximal-phalanx"
    ]
  },
  {
    "id": "FMA24455",
    "r": 3,
    "g": "Jari tangan",
    "en": "middle phalanx of right index finger",
    "name": "Phalanx media manus II",
    "label": "Telunjuk · tengah",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-index-finger-middle-phalanx"
    ]
  },
  {
    "id": "FMA23938",
    "r": 3,
    "g": "Jari tangan",
    "en": "middle phalanx of left index finger",
    "name": "Phalanx media manus II",
    "label": "Telunjuk · tengah",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-index-finger-middle-phalanx"
    ]
  },
  {
    "id": "FMA24460",
    "r": 3,
    "g": "Jari tangan",
    "en": "distal phalanx of right index finger",
    "name": "Phalanx distalis manus II",
    "label": "Telunjuk · ujung",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-index-finger-distal-phalanx"
    ]
  },
  {
    "id": "FMA23953",
    "r": 3,
    "g": "Jari tangan",
    "en": "distal phalanx of left index finger",
    "name": "Phalanx distalis manus II",
    "label": "Telunjuk · ujung",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-index-finger-distal-phalanx"
    ]
  },
  {
    "id": "FMA24452",
    "r": 3,
    "g": "Jari tangan",
    "en": "proximal phalanx of right middle finger",
    "name": "Phalanx proximalis manus III",
    "label": "Jari tengah · pangkal",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-middle-finger-proximal-phalanx"
    ]
  },
  {
    "id": "FMA71908",
    "r": 3,
    "g": "Jari tangan",
    "en": "proximal phalanx of left middle finger",
    "name": "Phalanx proximalis manus III",
    "label": "Jari tengah · pangkal",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-middle-finger-proximal-phalanx"
    ]
  },
  {
    "id": "FMA24456",
    "r": 3,
    "g": "Jari tangan",
    "en": "middle phalanx of right middle finger",
    "name": "Phalanx media manus III",
    "label": "Jari tengah · tengah",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-middle-finger-middle-phalanx"
    ]
  },
  {
    "id": "FMA23940",
    "r": 3,
    "g": "Jari tangan",
    "en": "middle phalanx of left middle finger",
    "name": "Phalanx media manus III",
    "label": "Jari tengah · tengah",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-middle-finger-middle-phalanx"
    ]
  },
  {
    "id": "FMA24461",
    "r": 3,
    "g": "Jari tangan",
    "en": "distal phalanx of right middle finger",
    "name": "Phalanx distalis manus III",
    "label": "Jari tengah · ujung",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-middle-finger-distal-phalanx"
    ]
  },
  {
    "id": "FMA23955",
    "r": 3,
    "g": "Jari tangan",
    "en": "distal phalanx of left middle finger",
    "name": "Phalanx distalis manus III",
    "label": "Jari tengah · ujung",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-middle-finger-distal-phalanx"
    ]
  },
  {
    "id": "FMA24453",
    "r": 3,
    "g": "Jari tangan",
    "en": "proximal phalanx of right ring finger",
    "name": "Phalanx proximalis manus IV",
    "label": "Jari manis · pangkal",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-ring-finger-proximal-phalanx"
    ]
  },
  {
    "id": "FMA71916",
    "r": 3,
    "g": "Jari tangan",
    "en": "proximal phalanx of left ring finger",
    "name": "Phalanx proximalis manus IV",
    "label": "Jari manis · pangkal",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-ring-finger-proximal-phalanx"
    ]
  },
  {
    "id": "FMA24457",
    "r": 3,
    "g": "Jari tangan",
    "en": "middle phalanx of right ring finger",
    "name": "Phalanx media manus IV",
    "label": "Jari manis · tengah",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-ring-finger-middle-phalanx"
    ]
  },
  {
    "id": "FMA23942",
    "r": 3,
    "g": "Jari tangan",
    "en": "middle phalanx of left ring finger",
    "name": "Phalanx media manus IV",
    "label": "Jari manis · tengah",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-ring-finger-middle-phalanx"
    ]
  },
  {
    "id": "FMA24462",
    "r": 3,
    "g": "Jari tangan",
    "en": "distal phalanx of right ring finger",
    "name": "Phalanx distalis manus IV",
    "label": "Jari manis · ujung",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-ring-finger-distal-phalanx"
    ]
  },
  {
    "id": "FMA23957",
    "r": 3,
    "g": "Jari tangan",
    "en": "distal phalanx of left ring finger",
    "name": "Phalanx distalis manus IV",
    "label": "Jari manis · ujung",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-ring-finger-distal-phalanx"
    ]
  },
  {
    "id": "FMA24454",
    "r": 3,
    "g": "Jari tangan",
    "en": "proximal phalanx of right little finger",
    "name": "Phalanx proximalis manus V",
    "label": "Kelingking · pangkal",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-little-finger-proximal-phalanx"
    ]
  },
  {
    "id": "FMA66791",
    "r": 3,
    "g": "Jari tangan",
    "en": "proximal phalanx of left little finger",
    "name": "Phalanx proximalis manus V",
    "label": "Kelingking · pangkal",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-little-finger-proximal-phalanx"
    ]
  },
  {
    "id": "FMA24458",
    "r": 3,
    "g": "Jari tangan",
    "en": "middle phalanx of right little finger",
    "name": "Phalanx media manus V",
    "label": "Kelingking · tengah",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-little-finger-middle-phalanx"
    ]
  },
  {
    "id": "FMA23944",
    "r": 3,
    "g": "Jari tangan",
    "en": "middle phalanx of left little finger",
    "name": "Phalanx media manus V",
    "label": "Kelingking · tengah",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-little-finger-middle-phalanx"
    ]
  },
  {
    "id": "FMA24463",
    "r": 3,
    "g": "Jari tangan",
    "en": "distal phalanx of right little finger",
    "name": "Phalanx distalis manus V",
    "label": "Kelingking · ujung",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-little-finger-distal-phalanx"
    ]
  },
  {
    "id": "FMA23959",
    "r": 3,
    "g": "Jari tangan",
    "en": "distal phalanx of left little finger",
    "name": "Phalanx distalis manus V",
    "label": "Kelingking · ujung",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-little-finger-distal-phalanx"
    ]
  },
  {
    "id": "FMA16586",
    "r": 4,
    "g": "Gelang panggul",
    "en": "right hip bone",
    "name": "Os coxae",
    "label": "Tulang panggul",
    "side": "Kanan",
    "hint": "pelvis pinggul koksa ilium ischium pubis",
    "nodes": [
      "right-hip-bone"
    ]
  },
  {
    "id": "FMA16587",
    "r": 4,
    "g": "Gelang panggul",
    "en": "left hip bone",
    "name": "Os coxae",
    "label": "Tulang panggul",
    "side": "Kiri",
    "hint": "pelvis pinggul koksa ilium ischium pubis",
    "nodes": [
      "left-hip-bone"
    ]
  },
  {
    "id": "FMA24474",
    "r": 5,
    "g": "Paha dan lutut",
    "en": "right femur",
    "name": "Femur",
    "label": "Tulang paha",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-femur"
    ]
  },
  {
    "id": "FMA24475",
    "r": 5,
    "g": "Paha dan lutut",
    "en": "left femur",
    "name": "Femur",
    "label": "Tulang paha",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-femur"
    ]
  },
  {
    "id": "FMA24486",
    "r": 5,
    "g": "Paha dan lutut",
    "en": "right patella",
    "name": "Patella",
    "label": "Tempurung lutut",
    "side": "Kanan",
    "hint": "patela",
    "nodes": [
      "right-patella"
    ]
  },
  {
    "id": "FMA24487",
    "r": 5,
    "g": "Paha dan lutut",
    "en": "left patella",
    "name": "Patella",
    "label": "Tempurung lutut",
    "side": "Kiri",
    "hint": "patela",
    "nodes": [
      "left-patella"
    ]
  },
  {
    "id": "FMA24477",
    "r": 5,
    "g": "Tungkai bawah",
    "en": "right tibia",
    "name": "Tibia",
    "label": "Tulang kering",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-tibia"
    ]
  },
  {
    "id": "FMA24478",
    "r": 5,
    "g": "Tungkai bawah",
    "en": "left tibia",
    "name": "Tibia",
    "label": "Tulang kering",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-tibia"
    ]
  },
  {
    "id": "FMA24480",
    "r": 5,
    "g": "Tungkai bawah",
    "en": "right fibula",
    "name": "Fibula",
    "label": "Tulang betis",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-fibula"
    ]
  },
  {
    "id": "FMA24481",
    "r": 5,
    "g": "Tungkai bawah",
    "en": "left fibula",
    "name": "Fibula",
    "label": "Tulang betis",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-fibula"
    ]
  },
  {
    "id": "FMA24482",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "right talus",
    "name": "Talus",
    "label": "Talus",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-talus"
    ]
  },
  {
    "id": "FMA24483",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "left talus",
    "name": "Talus",
    "label": "Talus",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-talus"
    ]
  },
  {
    "id": "FMA24497",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "right calcaneus",
    "name": "Calcaneus",
    "label": "Tulang tumit",
    "side": "Kanan",
    "hint": "kalkaneus",
    "nodes": [
      "right-calcaneus"
    ]
  },
  {
    "id": "FMA24498",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "left calcaneus",
    "name": "Calcaneus",
    "label": "Tulang tumit",
    "side": "Kiri",
    "hint": "kalkaneus",
    "nodes": [
      "left-calcaneus"
    ]
  },
  {
    "id": "FMA24500",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "navicular bone of right foot",
    "name": "Os naviculare",
    "label": "Navikular",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-navicular"
    ]
  },
  {
    "id": "FMA24501",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "navicular bone of left foot",
    "name": "Os naviculare",
    "label": "Navikular",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-navicular"
    ]
  },
  {
    "id": "FMA24528",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "right cuboid bone",
    "name": "Os cuboideum",
    "label": "Kuboid",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-cuboid"
    ]
  },
  {
    "id": "FMA24529",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "left cuboid bone",
    "name": "Os cuboideum",
    "label": "Kuboid",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-cuboid"
    ]
  },
  {
    "id": "FMA24521",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "right medial cuneiform bone",
    "name": "Os cuneiforme mediale",
    "label": "Kuneiform medial",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-medial-cuneiform"
    ]
  },
  {
    "id": "FMA24522",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "left medial cuneiform bone",
    "name": "Os cuneiforme mediale",
    "label": "Kuneiform medial",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-medial-cuneiform"
    ]
  },
  {
    "id": "FMA24523",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "right intermediate cuneiform bone",
    "name": "Os cuneiforme intermedium",
    "label": "Kuneiform tengah",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-intermediate-cuneiform"
    ]
  },
  {
    "id": "FMA24524",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "left intermediate cuneiform bone",
    "name": "Os cuneiforme intermedium",
    "label": "Kuneiform tengah",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-intermediate-cuneiform"
    ]
  },
  {
    "id": "FMA24525",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "right lateral cuneiform bone",
    "name": "Os cuneiforme laterale",
    "label": "Kuneiform lateral",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-lateral-cuneiform"
    ]
  },
  {
    "id": "FMA24526",
    "r": 5,
    "g": "Pergelangan kaki",
    "en": "left lateral cuneiform bone",
    "name": "Os cuneiforme laterale",
    "label": "Kuneiform lateral",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-lateral-cuneiform"
    ]
  },
  {
    "id": "FMA24507",
    "r": 5,
    "g": "Telapak kaki",
    "en": "right first metatarsal bone",
    "name": "Os metatarsale I",
    "label": "Telapak kaki 1",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-first-metatarsal-bone"
    ]
  },
  {
    "id": "FMA24508",
    "r": 5,
    "g": "Telapak kaki",
    "en": "left first metatarsal bone",
    "name": "Os metatarsale I",
    "label": "Telapak kaki 1",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-first-metatarsal-bone"
    ]
  },
  {
    "id": "FMA24509",
    "r": 5,
    "g": "Telapak kaki",
    "en": "right second metatarsal bone",
    "name": "Os metatarsale II",
    "label": "Telapak kaki 2",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-second-metatarsal-bone"
    ]
  },
  {
    "id": "FMA24510",
    "r": 5,
    "g": "Telapak kaki",
    "en": "left second metatarsal bone",
    "name": "Os metatarsale II",
    "label": "Telapak kaki 2",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-second-metatarsal-bone"
    ]
  },
  {
    "id": "FMA24511",
    "r": 5,
    "g": "Telapak kaki",
    "en": "right third metatarsal bone",
    "name": "Os metatarsale III",
    "label": "Telapak kaki 3",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-third-metatarsal-bone"
    ]
  },
  {
    "id": "FMA24512",
    "r": 5,
    "g": "Telapak kaki",
    "en": "left third metatarsal bone",
    "name": "Os metatarsale III",
    "label": "Telapak kaki 3",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-third-metatarsal-bone"
    ]
  },
  {
    "id": "FMA24513",
    "r": 5,
    "g": "Telapak kaki",
    "en": "right fourth metatarsal bone",
    "name": "Os metatarsale IV",
    "label": "Telapak kaki 4",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-fourth-metatarsal-bone"
    ]
  },
  {
    "id": "FMA24514",
    "r": 5,
    "g": "Telapak kaki",
    "en": "left fourth metatarsal bone",
    "name": "Os metatarsale IV",
    "label": "Telapak kaki 4",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-fourth-metatarsal-bone"
    ]
  },
  {
    "id": "FMA24515",
    "r": 5,
    "g": "Telapak kaki",
    "en": "right fifth metatarsal bone",
    "name": "Os metatarsale V",
    "label": "Telapak kaki 5",
    "side": "Kanan",
    "hint": "",
    "nodes": [
      "right-fifth-metatarsal-bone"
    ]
  },
  {
    "id": "FMA24516",
    "r": 5,
    "g": "Telapak kaki",
    "en": "left fifth metatarsal bone",
    "name": "Os metatarsale V",
    "label": "Telapak kaki 5",
    "side": "Kiri",
    "hint": "",
    "nodes": [
      "left-fifth-metatarsal-bone"
    ]
  },
  {
    "id": "FMA43253",
    "r": 5,
    "g": "Jari kaki",
    "en": "proximal phalanx of right big toe",
    "name": "Phalanx proximalis pedis I",
    "label": "Jari kaki 1 · pangkal",
    "side": "Kanan",
    "hint": "falang hallux ibu jari",
    "nodes": [
      "right-big-toe-proximal-phalanx"
    ]
  },
  {
    "id": "FMA43254",
    "r": 5,
    "g": "Jari kaki",
    "en": "proximal phalanx of left big toe",
    "name": "Phalanx proximalis pedis I",
    "label": "Jari kaki 1 · pangkal",
    "side": "Kiri",
    "hint": "falang hallux ibu jari",
    "nodes": [
      "left-big-toe-proximal-phalanx"
    ]
  },
  {
    "id": "FMA32650",
    "r": 5,
    "g": "Jari kaki",
    "en": "distal phalanx of right big toe",
    "name": "Phalanx distalis pedis I",
    "label": "Jari kaki 1 · ujung",
    "side": "Kanan",
    "hint": "falang hallux ibu jari",
    "nodes": [
      "right-big-toe-distal-phalanx"
    ]
  },
  {
    "id": "FMA32651",
    "r": 5,
    "g": "Jari kaki",
    "en": "distal phalanx of left big toe",
    "name": "Phalanx distalis pedis I",
    "label": "Jari kaki 1 · ujung",
    "side": "Kiri",
    "hint": "falang hallux ibu jari",
    "nodes": [
      "left-big-toe-distal-phalanx"
    ]
  },
  {
    "id": "FMA32634",
    "r": 5,
    "g": "Jari kaki",
    "en": "proximal phalanx of right second toe",
    "name": "Phalanx proximalis pedis II",
    "label": "Jari kaki 2 · pangkal",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-second-toe-proximal-phalanx"
    ]
  },
  {
    "id": "FMA32635",
    "r": 5,
    "g": "Jari kaki",
    "en": "proximal phalanx of left second toe",
    "name": "Phalanx proximalis pedis II",
    "label": "Jari kaki 2 · pangkal",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-second-toe-proximal-phalanx"
    ]
  },
  {
    "id": "FMA32642",
    "r": 5,
    "g": "Jari kaki",
    "en": "middle phalanx of right second toe",
    "name": "Phalanx media pedis II",
    "label": "Jari kaki 2 · tengah",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-second-toe-middle-phalanx"
    ]
  },
  {
    "id": "FMA32643",
    "r": 5,
    "g": "Jari kaki",
    "en": "middle phalanx of left second toe",
    "name": "Phalanx media pedis II",
    "label": "Jari kaki 2 · tengah",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-second-toe-middle-phalanx"
    ]
  },
  {
    "id": "FMA32652",
    "r": 5,
    "g": "Jari kaki",
    "en": "distal phalanx of right second toe",
    "name": "Phalanx distalis pedis II",
    "label": "Jari kaki 2 · ujung",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-second-toe-distal-phalanx"
    ]
  },
  {
    "id": "FMA32653",
    "r": 5,
    "g": "Jari kaki",
    "en": "distal phalanx of left second toe",
    "name": "Phalanx distalis pedis II",
    "label": "Jari kaki 2 · ujung",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-second-toe-distal-phalanx"
    ]
  },
  {
    "id": "FMA32636",
    "r": 5,
    "g": "Jari kaki",
    "en": "proximal phalanx of right third toe",
    "name": "Phalanx proximalis pedis III",
    "label": "Jari kaki 3 · pangkal",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-third-toe-proximal-phalanx"
    ]
  },
  {
    "id": "FMA32637",
    "r": 5,
    "g": "Jari kaki",
    "en": "proximal phalanx of left third toe",
    "name": "Phalanx proximalis pedis III",
    "label": "Jari kaki 3 · pangkal",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-third-toe-proximal-phalanx"
    ]
  },
  {
    "id": "FMA32644",
    "r": 5,
    "g": "Jari kaki",
    "en": "middle phalanx of right third toe",
    "name": "Phalanx media pedis III",
    "label": "Jari kaki 3 · tengah",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-third-toe-middle-phalanx"
    ]
  },
  {
    "id": "FMA32645",
    "r": 5,
    "g": "Jari kaki",
    "en": "middle phalanx of left third toe",
    "name": "Phalanx media pedis III",
    "label": "Jari kaki 3 · tengah",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-third-toe-middle-phalanx"
    ]
  },
  {
    "id": "FMA32654",
    "r": 5,
    "g": "Jari kaki",
    "en": "distal phalanx of right third toe",
    "name": "Phalanx distalis pedis III",
    "label": "Jari kaki 3 · ujung",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-third-toe-distal-phalanx"
    ]
  },
  {
    "id": "FMA32655",
    "r": 5,
    "g": "Jari kaki",
    "en": "distal phalanx of left third toe",
    "name": "Phalanx distalis pedis III",
    "label": "Jari kaki 3 · ujung",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-third-toe-distal-phalanx"
    ]
  },
  {
    "id": "FMA32638",
    "r": 5,
    "g": "Jari kaki",
    "en": "proximal phalanx of right fourth toe",
    "name": "Phalanx proximalis pedis IV",
    "label": "Jari kaki 4 · pangkal",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-fourth-toe-proximal-phalanx"
    ]
  },
  {
    "id": "FMA32639",
    "r": 5,
    "g": "Jari kaki",
    "en": "proximal phalanx of left fourth toe",
    "name": "Phalanx proximalis pedis IV",
    "label": "Jari kaki 4 · pangkal",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-fourth-toe-proximal-phalanx"
    ]
  },
  {
    "id": "FMA32646",
    "r": 5,
    "g": "Jari kaki",
    "en": "middle phalanx of right fourth toe",
    "name": "Phalanx media pedis IV",
    "label": "Jari kaki 4 · tengah",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-fourth-toe-middle-phalanx"
    ]
  },
  {
    "id": "FMA32647",
    "r": 5,
    "g": "Jari kaki",
    "en": "middle phalanx of left fourth toe",
    "name": "Phalanx media pedis IV",
    "label": "Jari kaki 4 · tengah",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-fourth-toe-middle-phalanx"
    ]
  },
  {
    "id": "FMA32656",
    "r": 5,
    "g": "Jari kaki",
    "en": "distal phalanx of right fourth toe",
    "name": "Phalanx distalis pedis IV",
    "label": "Jari kaki 4 · ujung",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-fourth-toe-distal-phalanx"
    ]
  },
  {
    "id": "FMA32657",
    "r": 5,
    "g": "Jari kaki",
    "en": "distal phalanx of left fourth toe",
    "name": "Phalanx distalis pedis IV",
    "label": "Jari kaki 4 · ujung",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-fourth-toe-distal-phalanx"
    ]
  },
  {
    "id": "FMA32640",
    "r": 5,
    "g": "Jari kaki",
    "en": "proximal phalanx of right little toe",
    "name": "Phalanx proximalis pedis V",
    "label": "Jari kaki 5 · pangkal",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-little-toe-proximal-phalanx"
    ]
  },
  {
    "id": "FMA32641",
    "r": 5,
    "g": "Jari kaki",
    "en": "proximal phalanx of left little toe",
    "name": "Phalanx proximalis pedis V",
    "label": "Jari kaki 5 · pangkal",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-little-toe-proximal-phalanx"
    ]
  },
  {
    "id": "FMA230986",
    "r": 5,
    "g": "Jari kaki",
    "en": "middle phalanx of right little toe",
    "name": "Phalanx media pedis V",
    "label": "Jari kaki 5 · tengah",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-little-toe-middle-phalanx"
    ]
  },
  {
    "id": "FMA230988",
    "r": 5,
    "g": "Jari kaki",
    "en": "middle phalanx of left little toe",
    "name": "Phalanx media pedis V",
    "label": "Jari kaki 5 · tengah",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-little-toe-middle-phalanx"
    ]
  },
  {
    "id": "FMA32658",
    "r": 5,
    "g": "Jari kaki",
    "en": "distal phalanx of right little toe",
    "name": "Phalanx distalis pedis V",
    "label": "Jari kaki 5 · ujung",
    "side": "Kanan",
    "hint": "falang",
    "nodes": [
      "right-little-toe-distal-phalanx"
    ]
  },
  {
    "id": "FMA32659",
    "r": 5,
    "g": "Jari kaki",
    "en": "distal phalanx of left little toe",
    "name": "Phalanx distalis pedis V",
    "label": "Jari kaki 5 · ujung",
    "side": "Kiri",
    "hint": "falang",
    "nodes": [
      "left-little-toe-distal-phalanx"
    ]
  }
];

export const EPITOME_SCAPULA_27: ShoulderLandmark[] = [
  {
    "globalIndex": 0,
    "bone": "S",
    "uid": "S-1145",
    "ta": "1145",
    "group": 0,
    "groupName": "Bilah",
    "name": "Fossa subscapularis",
    "alias": "Lekuk subskapula",
    "note": "Cekungan lebar pada sisi kostal menghadap iga. Di sinilah origo m. subscapularis. Insersinya berada pada tuberculum minus humeri.",
    "synonyms": [],
    "normPos": [
      0.615,
      0.582,
      0.248
    ],
    "yaw": 30,
    "pitch": 0
  },
  {
    "globalIndex": 1,
    "bone": "S",
    "uid": "S-1150",
    "ta": "1150",
    "group": 0,
    "groupName": "Bilah",
    "name": "Fossa supraspinata",
    "alias": "Lekuk di atas spina",
    "note": "Cekungan posterior di atas spina scapulae ini menjadi tempat origo m. supraspinatus. Tendonnya melintas di bawah acromion menuju humerus.",
    "synonyms": [],
    "normPos": [
      0.782,
      0.824,
      0.323
    ],
    "yaw": 215,
    "pitch": 45
  },
  {
    "globalIndex": 2,
    "bone": "S",
    "uid": "S-1151",
    "ta": "1151",
    "group": 0,
    "groupName": "Bilah",
    "name": "Fossa infraspinata",
    "alias": "Lekuk di bawah spina",
    "note": "Cekungan posterior yang luas di bawah spina scapulae. Sebagian besar permukaan ini menjadi tempat origo m. infraspinatus.",
    "synonyms": [],
    "normPos": [
      0.617,
      0.508,
      0.18
    ],
    "yaw": 210,
    "pitch": 0
  },
  {
    "globalIndex": 3,
    "bone": "S",
    "uid": "S-1155",
    "ta": "1155",
    "group": 0,
    "groupName": "Bilah",
    "name": "Margo medialis scapulae",
    "alias": "Tepi medial",
    "note": "Tepi panjang yang menghadap kolumna vertebralis. Bandingkan perlekatan otot di sisi posterior dengan insersi m. serratus anterior pada sisi kostal.",
    "synonyms": [],
    "normPos": [
      0.98,
      0.483,
      0.054
    ],
    "yaw": 30,
    "pitch": 0
  },
  {
    "globalIndex": 4,
    "bone": "S",
    "uid": "S-1156",
    "ta": "1156",
    "group": 0,
    "groupName": "Bilah",
    "name": "Angulus superior scapulae",
    "alias": "Sudut atas",
    "note": "Pertemuan margo superior dan margo medialis. M. levator scapulae melekat pada tepi medial di dekat sudut ini.",
    "synonyms": [],
    "normPos": [
      0.937,
      0.953,
      0.297
    ],
    "yaw": 210,
    "pitch": 0
  },
  {
    "globalIndex": 5,
    "bone": "S",
    "uid": "S-1157",
    "ta": "1157",
    "group": 0,
    "groupName": "Bilah",
    "name": "Margo superior scapulae",
    "alias": "Tepi atas",
    "note": "Telusuri dari angulus superior ke arah pangkal processus coracoideus. Incisura scapulae berada dekat ujung lateral tepi ini.",
    "synonyms": [],
    "normPos": [
      0.721,
      0.875,
      0.467
    ],
    "yaw": 215,
    "pitch": 45
  },
  {
    "globalIndex": 6,
    "bone": "S",
    "uid": "S-1158",
    "ta": "1158",
    "group": 0,
    "groupName": "Bilah",
    "name": "Incisura scapulae",
    "alias": "Takik supraskapular",
    "note": "Takik pada tepi atas di sisi medial pangkal processus coracoideus. N. suprascapularis melewati takik ini di bawah ligamentum transversum scapulae superius.",
    "synonyms": [
      "Incisura suprascapularis"
    ],
    "normPos": [
      0.49,
      0.81,
      0.55
    ],
    "yaw": 74,
    "pitch": 5
  },
  {
    "globalIndex": 7,
    "bone": "S",
    "uid": "S-1166",
    "ta": "1166",
    "group": 0,
    "groupName": "Bilah",
    "name": "Margo lateralis scapulae",
    "alias": "Tepi lateral",
    "note": "Tepi yang lebih tebal ini membentang dari daerah infraglenoid menuju angulus inferior di sisi aksila.",
    "synonyms": [],
    "normPos": [
      0.329,
      0.399,
      0.337
    ],
    "yaw": 210,
    "pitch": 0
  },
  {
    "globalIndex": 8,
    "bone": "S",
    "uid": "S-1167",
    "ta": "1167",
    "group": 0,
    "groupName": "Bilah",
    "name": "Angulus inferior scapulae",
    "alias": "Sudut bawah",
    "note": "Pertemuan tepi medial dan lateral di ujung bawah bilah. Perhatikan insersi bagian bawah m. serratus anterior pada sisi kostal.",
    "synonyms": [],
    "normPos": [
      0.645,
      0.02,
      0.02
    ],
    "yaw": 210,
    "pitch": 0
  },
  {
    "globalIndex": 9,
    "bone": "S",
    "uid": "S-1147",
    "ta": "1147",
    "group": 1,
    "groupName": "Prosesus",
    "name": "Spina scapulae",
    "alias": "Spina skapula",
    "note": "Rigi tulang di sisi posterior ini memisahkan fossa supraspinata dari fossa infraspinata. Ujung lateralnya berlanjut menjadi acromion.",
    "synonyms": [],
    "normPos": [
      0.439,
      0.858,
      0.191
    ],
    "yaw": 210,
    "pitch": 0
  },
  {
    "globalIndex": 10,
    "bone": "S",
    "uid": "S-1148",
    "ta": "1148",
    "group": 1,
    "groupName": "Prosesus",
    "name": "Tuberculum deltoideum",
    "alias": "Tuberkel deltoid pada spina",
    "note": "Cari tonjolan pada bibir bawah rigi spina, di sebelah lateral akarnya. Bagian posterior m. deltoideus berorigo di sepanjang bibir bawah ini.",
    "synonyms": [],
    "normPos": [
      0.668,
      0.77,
      0.075
    ],
    "yaw": 215,
    "pitch": 45
  },
  {
    "globalIndex": 11,
    "bone": "S",
    "uid": "S-1149",
    "ta": "1149",
    "group": 1,
    "groupName": "Prosesus",
    "name": "Incisura spinoglenoidea",
    "alias": "Takik spinoglenoid",
    "note": "Lekukan di antara tepi lateral spina dan leher glenoid. N. suprascapularis melintas di sini menuju fossa infraspinata.",
    "synonyms": [],
    "normPos": [
      0.246,
      0.818,
      0.436
    ],
    "yaw": -117,
    "pitch": 8
  },
  {
    "globalIndex": 12,
    "bone": "S",
    "uid": "S-1152",
    "ta": "1152",
    "group": 1,
    "groupName": "Prosesus",
    "name": "Acromion",
    "alias": "Akromion",
    "note": "Kelanjutan lateral spina scapulae ini membentuk atap di atas sendi bahu. Sisi medialnya bersendi dengan clavicula.",
    "synonyms": [],
    "normPos": [
      0.044,
      0.98,
      0.496
    ],
    "yaw": 215,
    "pitch": 45
  },
  {
    "globalIndex": 13,
    "bone": "S",
    "uid": "S-1153",
    "ta": "1153",
    "group": 1,
    "groupName": "Prosesus",
    "name": "Facies articularis clavicularis",
    "alias": "Faset klavikula pada akromion",
    "note": "Bidang sendi kecil pada tepi medial acromion bertemu dengan ujung lateral clavicula pada sendi akromioklavikular.",
    "synonyms": [],
    "normPos": [
      0.183,
      0.98,
      0.659
    ],
    "yaw": 74,
    "pitch": 5
  },
  {
    "globalIndex": 14,
    "bone": "S",
    "uid": "S-1154",
    "ta": "1154",
    "group": 1,
    "groupName": "Prosesus",
    "name": "Angulus acromii",
    "alias": "Sudut akromion",
    "note": "Perubahan arah yang tegas di bagian posterolateral acromion, pada peralihan dari rigi spina ke tepi lateral acromion.",
    "synonyms": [],
    "normPos": [
      0.02,
      0.921,
      0.362
    ],
    "yaw": 215,
    "pitch": 45
  },
  {
    "globalIndex": 15,
    "bone": "S",
    "uid": "S-1159",
    "ta": "1159",
    "group": 1,
    "groupName": "Prosesus",
    "name": "Processus coracoideus",
    "alias": "Prosesus korakoid",
    "note": "Tonjolan mirip paruh yang mengarah ke anterior. M. pectoralis minor berinsersi di sini. Caput breve m. bicipitis brachii dan m. coracobrachialis berorigo pada ujungnya.",
    "synonyms": [],
    "normPos": [
      0.303,
      0.884,
      0.98
    ],
    "yaw": 30,
    "pitch": 0
  },
  {
    "globalIndex": 16,
    "bone": "S",
    "uid": "S-1160",
    "ta": "1160",
    "group": 1,
    "groupName": "Prosesus",
    "name": "Angulus lateralis scapulae",
    "alias": "Sudut lateral",
    "note": "Bagian lateral yang menebal dan menopang fossa glenoidea. Amati keseluruhan sudut dari arah anterior sebelum beralih ke permukaan sendinya.",
    "synonyms": [],
    "normPos": [
      0.281,
      0.731,
      0.725
    ],
    "yaw": 30,
    "pitch": 0
  },
  {
    "globalIndex": 17,
    "bone": "S",
    "uid": "S-1162",
    "ta": "1162",
    "group": 1,
    "groupName": "Prosesus",
    "name": "Fossa glenoidea",
    "alias": "Rongga glenoid · Cavitas glenoidalis",
    "note": "Permukaan sendi dangkal di sudut lateral ini menerima caput humeri. Labrum glenoidale menambah kedalaman rongga dan tidak ditampilkan pada model tulang ini.",
    "synonyms": [
      "Cavitas glenoidalis",
      "Cavitas glenoidalis scapulae",
      "Fossa glenoidea scapulae"
    ],
    "normPos": [
      0.203,
      0.763,
      0.645
    ],
    "yaw": -65,
    "pitch": 0
  },
  {
    "globalIndex": 18,
    "bone": "S",
    "uid": "S-1163",
    "ta": "1163",
    "group": 1,
    "groupName": "Prosesus",
    "name": "Tuberculum supraglenoideum",
    "alias": "Tuberkel di atas glenoid",
    "note": "Tonjolan di tepi atas glenoid dekat pangkal processus coracoideus. Caput longum m. bicipitis brachii berorigo di sini dan pada labrum superior.",
    "synonyms": [],
    "normPos": [
      0.243,
      0.893,
      0.671
    ],
    "yaw": -65,
    "pitch": 0
  },
  {
    "globalIndex": 19,
    "bone": "S",
    "uid": "S-1164",
    "ta": "1164",
    "group": 1,
    "groupName": "Prosesus",
    "name": "Tuberculum infraglenoideum",
    "alias": "Tuberkel di bawah glenoid",
    "note": "Tonjolan kasar pada tepi lateral tepat di bawah glenoid. Di sini terdapat origo caput longum m. tricipitis brachii.",
    "synonyms": [],
    "normPos": [
      0.132,
      0.641,
      0.577
    ],
    "yaw": -85,
    "pitch": 0
  },
  {
    "globalIndex": 20,
    "bone": "S",
    "uid": "S-1165",
    "ta": "1165",
    "group": 1,
    "groupName": "Prosesus",
    "name": "Collum scapulae",
    "alias": "Leher skapula",
    "note": "Bagian yang menyempit di sebelah medial tepi glenoid. Telusuri peralihannya dari daerah sendi ke badan scapula.",
    "synonyms": [],
    "normPos": [
      0.22,
      0.766,
      0.522
    ],
    "yaw": -117,
    "pitch": 8
  },
  {
    "globalIndex": 21,
    "bone": "S",
    "uid": "S-INS-01",
    "ta": "INS-01",
    "group": 2,
    "groupName": "Insersi",
    "name": "Musculus trapezius",
    "alias": "Insersi pada spina dan akromion",
    "note": "Serabut otot ini berinsersi pada bibir atas rigi spina dan tepi medial acromion. Bagian insersi pada clavicula berada di luar model ini.",
    "synonyms": [],
    "normPos": [
      0.317,
      0.907,
      0.243
    ],
    "yaw": 215,
    "pitch": 45
  },
  {
    "globalIndex": 22,
    "bone": "S",
    "uid": "S-INS-02",
    "ta": "INS-02",
    "group": 2,
    "groupName": "Insersi",
    "name": "Musculus levator scapulae",
    "alias": "Insersi dekat sudut atas",
    "note": "Ikuti tepi medial dari angulus superior ke arah akar spina. Perlekatan ini berada di atas insersi m. rhomboideus minor.",
    "synonyms": [],
    "normPos": [
      0.98,
      0.863,
      0.182
    ],
    "yaw": 210,
    "pitch": 0
  },
  {
    "globalIndex": 23,
    "bone": "S",
    "uid": "S-INS-03",
    "ta": "INS-03",
    "group": 2,
    "groupName": "Insersi",
    "name": "Musculus rhomboideus minor",
    "alias": "Insersi setinggi akar spina",
    "note": "Perlekatan pendek pada tepi medial setinggi akar spina. Letaknya di antara insersi m. levator scapulae dan m. rhomboideus major.",
    "synonyms": [],
    "normPos": [
      0.975,
      0.705,
      0.049
    ],
    "yaw": 210,
    "pitch": 0
  },
  {
    "globalIndex": 24,
    "bone": "S",
    "uid": "S-INS-04",
    "ta": "INS-04",
    "group": 2,
    "groupName": "Insersi",
    "name": "Musculus rhomboideus major",
    "alias": "Insersi di bawah akar spina",
    "note": "Pada sisi posterior, ikuti tepi medial dari bawah akar spina ke arah angulus inferior. Bandingkan dengan m. serratus anterior di sisi kostal.",
    "synonyms": [],
    "normPos": [
      0.923,
      0.418,
      0.02
    ],
    "yaw": 210,
    "pitch": 0
  },
  {
    "globalIndex": 25,
    "bone": "S",
    "uid": "S-INS-05",
    "ta": "INS-05",
    "group": 2,
    "groupName": "Insersi",
    "name": "Musculus serratus anterior",
    "alias": "Insersi pada sisi kostal",
    "note": "Insersi mengikuti sisi kostal tepi medial dari daerah angulus superior hingga angulus inferior. Serabut bawah melekat luas dekat sudut bawah.",
    "synonyms": [],
    "normPos": [
      0.764,
      0.083,
      0.02
    ],
    "yaw": 30,
    "pitch": 0
  },
  {
    "globalIndex": 26,
    "bone": "S",
    "uid": "S-INS-06",
    "ta": "INS-06",
    "group": 2,
    "groupName": "Insersi",
    "name": "Musculus pectoralis minor",
    "alias": "Insersi pada prosesus korakoid",
    "note": "Serabut dari iga menuju tepi medial dan permukaan superior processus coracoideus. Bedakan dari origo bersama dua otot di ujung prosesus ini.",
    "synonyms": [],
    "normPos": [
      0.343,
      0.927,
      0.906
    ],
    "yaw": 40,
    "pitch": 28
  }
];

export const EPITOME_CLAVICLE_15: ShoulderLandmark[] = [
  {
    "globalIndex": 27,
    "bone": "C",
    "uid": "C-1169",
    "ta": "1169",
    "group": 0,
    "groupName": "Medial",
    "name": "Extremitas sternalis",
    "alias": "Ujung sternal",
    "note": "Ujung medial lebih tebal daripada ujung akromial. Di sisi ini clavicula berhubungan dengan manubrium sterni melalui sendi sternoklavikular.",
    "synonyms": [],
    "normPos": [
      0.946,
      0.223,
      0.96
    ],
    "yaw": 0,
    "pitch": 0
  },
  {
    "globalIndex": 28,
    "bone": "C",
    "uid": "C-1170",
    "ta": "1170",
    "group": 0,
    "groupName": "Medial",
    "name": "Facies articularis sternalis",
    "alias": "Bidang sendi sternal",
    "note": "Bidang pada ujung medial menghadap incisura clavicularis pada manubrium sterni. Sendi sternoklavikular memiliki diskus artikular.",
    "synonyms": [],
    "normPos": [
      0.98,
      0.231,
      0.61
    ],
    "yaw": 75,
    "pitch": -8
  },
  {
    "globalIndex": 29,
    "bone": "C",
    "uid": "C-1171",
    "ta": "1171",
    "group": 0,
    "groupName": "Medial",
    "name": "Impressio ligamenti costoclavicularis",
    "alias": "Jejak ligamen kostoklavikular",
    "note": "Daerah kasar di sisi inferior dekat ujung sternal merupakan tempat perlekatan ligamen yang menghubungkan clavicula dengan iga pertama dan kartilagonya.",
    "synonyms": [
      "Tuberositas costalis"
    ],
    "normPos": [
      0.872,
      0.02,
      0.759
    ],
    "yaw": 0,
    "pitch": -80
  },
  {
    "globalIndex": 30,
    "bone": "C",
    "uid": "C-1172",
    "ta": "1172",
    "group": 0,
    "groupName": "Medial",
    "name": "Corpus claviculae",
    "alias": "Batang klavikula",
    "note": "Dilihat dari superior, dua pertiga medial batang cembung ke anterior. Sepertiga lateral cekung ke anterior. Lengkungan ganda ini membentuk huruf S.",
    "synonyms": [],
    "normPos": [
      0.561,
      0.98,
      0.769
    ],
    "yaw": 0,
    "pitch": 80
  },
  {
    "globalIndex": 31,
    "bone": "C",
    "uid": "C-1173",
    "ta": "1173",
    "group": 0,
    "groupName": "Medial",
    "name": "Sulcus musculi subclavii",
    "alias": "Alur subklavius",
    "note": "Alur pada sisi inferior bagian tengah batang. Telusuri alur ini di antara jejak ligamen kostoklavikular dan daerah perlekatan ligamen korakoklavikular.",
    "synonyms": [],
    "normPos": [
      0.459,
      0.597,
      0.506
    ],
    "yaw": 0,
    "pitch": -80
  },
  {
    "globalIndex": 32,
    "bone": "C",
    "uid": "C-1174",
    "ta": "1174",
    "group": 1,
    "groupName": "Lateral",
    "name": "Extremitas acromialis",
    "alias": "Ujung akromial",
    "note": "Ujung lateral pipih dari atas ke bawah. Bandingkan dengan ujung sternal yang tebal. Acromion scapulae berada di sisi lateral ujung ini.",
    "synonyms": [],
    "normPos": [
      0.041,
      0.863,
      0.39
    ],
    "yaw": 0,
    "pitch": 65
  },
  {
    "globalIndex": 33,
    "bone": "C",
    "uid": "C-1175",
    "ta": "1175",
    "group": 1,
    "groupName": "Lateral",
    "name": "Facies articularis acromialis",
    "alias": "Bidang sendi akromial",
    "note": "Faset kecil di ujung lateral clavicula berhadapan dengan facies articularis clavicularis pada acromion. Keduanya membentuk sendi akromioklavikular.",
    "synonyms": [],
    "normPos": [
      0.02,
      0.286,
      0.398
    ],
    "yaw": -77,
    "pitch": -15
  },
  {
    "globalIndex": 34,
    "bone": "C",
    "uid": "C-1176",
    "ta": "1176",
    "group": 1,
    "groupName": "Lateral",
    "name": "Tuberositas ligamenti coracoclavicularis",
    "alias": "Daerah perlekatan ligamen korakoklavikular",
    "note": "Pada sisi inferior dekat ujung akromial terdapat satu kompleks perlekatan. Sorotan mencakup tuberculum conoideum dan linea trapezoidea.",
    "synonyms": [
      "Tuberositas coracoidea"
    ],
    "normPos": [
      0.167,
      0.263,
      0.18
    ],
    "yaw": 0,
    "pitch": -80
  },
  {
    "globalIndex": 35,
    "bone": "C",
    "uid": "C-1177",
    "ta": "1177",
    "group": 1,
    "groupName": "Lateral",
    "name": "Tuberculum conoideum",
    "alias": "Tuberkel konoid",
    "note": "Tonjolan posteroinferior di dekat peralihan ke sepertiga lateral. Ligamentum conoideum melekat di sini dan berlanjut ke pangkal processus coracoideus.",
    "synonyms": [],
    "normPos": [
      0.227,
      0.126,
      0.095
    ],
    "yaw": 0,
    "pitch": -80
  },
  {
    "globalIndex": 36,
    "bone": "C",
    "uid": "C-1178",
    "ta": "1178",
    "group": 1,
    "groupName": "Lateral",
    "name": "Linea trapezoidea",
    "alias": "Garis trapesoid",
    "note": "Rigi kasar ini mengarah ke lateral dan anterior dari tuberkel konoid. Di sini melekat komponen trapesoid ligamen korakoklavikular.",
    "synonyms": [],
    "normPos": [
      0.106,
      0.269,
      0.295
    ],
    "yaw": 0,
    "pitch": -80
  },
  {
    "globalIndex": 37,
    "bone": "C",
    "uid": "C-ORI-01",
    "ta": "ORI-01",
    "group": 2,
    "groupName": "Otot",
    "name": "Musculus sternocleidomastoideus",
    "alias": "Origo kepala klavikular",
    "note": "Caput claviculare berasal dari sisi superior sepertiga medial clavicula. Bandingkan dengan caput sternale yang berasal dari manubrium sterni.",
    "synonyms": [],
    "normPos": [
      0.856,
      0.667,
      0.864
    ],
    "yaw": 0,
    "pitch": 80
  },
  {
    "globalIndex": 38,
    "bone": "C",
    "uid": "C-ORI-02",
    "ta": "ORI-02",
    "group": 2,
    "groupName": "Otot",
    "name": "Musculus pectoralis major",
    "alias": "Origo bagian klavikular",
    "note": "Pars clavicularis berorigo pada permukaan anterior separuh medial clavicula. Serabutnya menuju humerus.",
    "synonyms": [],
    "normPos": [
      0.748,
      0.478,
      0.98
    ],
    "yaw": 0,
    "pitch": 0
  },
  {
    "globalIndex": 39,
    "bone": "C",
    "uid": "C-INS-01",
    "ta": "INS-01",
    "group": 2,
    "groupName": "Otot",
    "name": "Musculus subclavius",
    "alias": "Insersi di alur subklavius",
    "note": "Otot dari pertemuan iga pertama dan kartilagonya berinsersi pada alur di permukaan inferior sepertiga tengah clavicula.",
    "synonyms": [],
    "normPos": [
      0.537,
      0.524,
      0.606
    ],
    "yaw": 0,
    "pitch": -80
  },
  {
    "globalIndex": 40,
    "bone": "C",
    "uid": "C-ORI-03",
    "ta": "ORI-03",
    "group": 2,
    "groupName": "Otot",
    "name": "Musculus deltoideus",
    "alias": "Origo bagian klavikular",
    "note": "Serabut anterior berorigo di tepi anterior sepertiga lateral clavicula. Bagian lainnya berorigo di acromion dan spina scapulae.",
    "synonyms": [],
    "normPos": [
      0.151,
      0.543,
      0.486
    ],
    "yaw": 0,
    "pitch": 12
  },
  {
    "globalIndex": 41,
    "bone": "C",
    "uid": "C-INS-02",
    "ta": "INS-02",
    "group": 2,
    "groupName": "Otot",
    "name": "Musculus trapezius",
    "alias": "Insersi pada tepi posterior",
    "note": "Serabut atas berinsersi pada tepi posterior sepertiga lateral clavicula. Insersi lain berada pada acromion dan spina scapulae.",
    "synonyms": [],
    "normPos": [
      0.125,
      0.587,
      0.02
    ],
    "yaw": 180,
    "pitch": 12
  }
];

export const EPITOME_HUMERUS_27: ShoulderLandmark[] = [
  {
    "globalIndex": 42,
    "bone": "H",
    "uid": "H-1181",
    "ta": "1181",
    "group": 0,
    "groupName": "Proksimal",
    "name": "Caput humeri",
    "alias": "Kepala humerus",
    "note": "Permukaan sendi yang cembung menghadap medial, superior, dan sedikit posterior. Permukaan ini bersendi dengan fossa glenoidea scapulae (cavitas glenoidalis).",
    "synonyms": [],
    "normPos": [
      0.968,
      0.98,
      0.298
    ],
    "yaw": 52,
    "pitch": 14
  },
  {
    "globalIndex": 43,
    "bone": "H",
    "uid": "H-1182",
    "ta": "1182",
    "group": 0,
    "groupName": "Proksimal",
    "name": "Collum anatomicum humeri",
    "alias": "Leher anatomis",
    "note": "Alur dangkal di tepi permukaan sendi kepala. Ikuti batasnya sebelum beralih ke kedua tuberkel.",
    "synonyms": [],
    "normPos": [
      0.771,
      0.98,
      0.812
    ],
    "yaw": 26,
    "pitch": 8
  },
  {
    "globalIndex": 44,
    "bone": "H",
    "uid": "H-1183",
    "ta": "1183",
    "group": 0,
    "groupName": "Proksimal",
    "name": "Collum chirurgicum humeri",
    "alias": "Leher bedah",
    "note": "Daerah peralihan di bawah kedua tuberkel menuju batang. N. axillaris dan a. circumflexa humeri posterior berhubungan erat dengan bagian ini.",
    "synonyms": [],
    "normPos": [
      0.682,
      0.864,
      0.611
    ],
    "yaw": 28,
    "pitch": 0
  },
  {
    "globalIndex": 45,
    "bone": "H",
    "uid": "H-1184",
    "ta": "1184",
    "group": 0,
    "groupName": "Proksimal",
    "name": "Tuberculum majus",
    "alias": "Tuberkel besar",
    "note": "Tiga faset berurutan dari depan ke belakang. Pilih faset untuk melihat tempat insersi utama. Serat tendon dapat saling bertumpang tindih.",
    "synonyms": [],
    "normPos": [
      0.192,
      0.98,
      0.156
    ],
    "yaw": -104,
    "pitch": 29
  },
  {
    "globalIndex": 46,
    "bone": "H",
    "uid": "H-1185",
    "ta": "1185",
    "group": 0,
    "groupName": "Proksimal",
    "name": "Tuberculum minus",
    "alias": "Tuberkel kecil",
    "note": "M. subscapularis berinsersi pada tonjolan anterior di sisi medial sulcus intertubercularis.",
    "synonyms": [],
    "normPos": [
      0.59,
      0.958,
      0.98
    ],
    "yaw": 15,
    "pitch": 9
  },
  {
    "globalIndex": 47,
    "bone": "H",
    "uid": "H-1186",
    "ta": "1186",
    "group": 0,
    "groupName": "Proksimal",
    "name": "Sulcus intertubercularis",
    "alias": "Alur antartuberkel",
    "note": "Tendon caput longum m. bicipitis brachii melintas di alur ini. M. latissimus dorsi berinsersi pada dasar alur lebih ke distal.",
    "synonyms": [],
    "normPos": [
      0.423,
      0.941,
      0.811
    ],
    "yaw": -3,
    "pitch": 6
  },
  {
    "globalIndex": 48,
    "bone": "H",
    "uid": "H-1187",
    "ta": "1187",
    "group": 0,
    "groupName": "Proksimal",
    "name": "Crista tuberculi majoris",
    "alias": "Bibir lateral alur",
    "note": "Bibir lateral sulcus intertubercularis berlanjut dari tuberculum majus. Ikuti relief insersi m. pectoralis major ke distal.",
    "synonyms": [],
    "normPos": [
      0.39,
      0.805,
      0.76
    ],
    "yaw": -12,
    "pitch": 3
  },
  {
    "globalIndex": 49,
    "bone": "H",
    "uid": "H-1188",
    "ta": "1188",
    "group": 0,
    "groupName": "Proksimal",
    "name": "Crista tuberculi minoris",
    "alias": "Bibir medial alur",
    "note": "Bibir medial sulcus intertubercularis berlanjut dari tuberculum minus. M. teres major berinsersi di sepanjang bibir ini.",
    "synonyms": [],
    "normPos": [
      0.554,
      0.819,
      0.755
    ],
    "yaw": 14,
    "pitch": 3
  },
  {
    "globalIndex": 50,
    "bone": "H",
    "uid": "H-1189",
    "ta": "1189",
    "group": 1,
    "groupName": "Batang",
    "name": "Corpus humeri",
    "alias": "Batang humerus",
    "note": "Batang menghubungkan kedua ujung tulang. Penampangnya berubah dari relatif bulat di proksimal menjadi lebih segitiga ke distal.",
    "synonyms": [],
    "normPos": [
      0.594,
      0.641,
      0.584
    ],
    "yaw": 18,
    "pitch": 0
  },
  {
    "globalIndex": 51,
    "bone": "H",
    "uid": "H-1191",
    "ta": "1191",
    "group": 1,
    "groupName": "Batang",
    "name": "Margo anterior humeri",
    "alias": "Tepi anterior",
    "note": "Tepi ini berlanjut dari crista tuberculi majoris dan memisahkan permukaan anteromedial dari anterolateral.",
    "synonyms": [],
    "normPos": [
      0.542,
      0.335,
      0.499
    ],
    "yaw": 1,
    "pitch": 0
  },
  {
    "globalIndex": 52,
    "bone": "H",
    "uid": "H-1192",
    "ta": "1192",
    "group": 1,
    "groupName": "Batang",
    "name": "Facies anterolateralis humeri",
    "alias": "Permukaan anterolateral",
    "note": "Bidang antara tepi anterior dan lateral. Sebagian m. brachialis berasal dari bidang ini, di sebelah distal tuberositas deltoidea.",
    "synonyms": [],
    "normPos": [
      0.429,
      0.362,
      0.372
    ],
    "yaw": -45,
    "pitch": 0
  },
  {
    "globalIndex": 53,
    "bone": "H",
    "uid": "H-1193",
    "ta": "1193",
    "group": 1,
    "groupName": "Batang",
    "name": "Tuberositas deltoidea",
    "alias": "Tuberositas deltoid",
    "note": "Insersi m. deltoideus membentuk relief kasar menyerupai V di sisi lateral. Pada model ini, bagian posterior lebih lebar dan kedua lengan menyatu ke distal.",
    "synonyms": [],
    "normPos": [
      0.356,
      0.544,
      0.328
    ],
    "yaw": -74,
    "pitch": 0
  },
  {
    "globalIndex": 54,
    "bone": "H",
    "uid": "H-1196",
    "ta": "1196",
    "group": 1,
    "groupName": "Batang",
    "name": "Facies posterior humeri",
    "alias": "Permukaan posterior",
    "note": "Permukaan belakang batang dilintasi alur saraf radial. Caput laterale dan caput mediale m. tricipitis brachii berasal dari dua sisi alur ini.",
    "synonyms": [],
    "normPos": [
      0.506,
      0.331,
      0.02
    ],
    "yaw": 180,
    "pitch": 0
  },
  {
    "globalIndex": 55,
    "bone": "H",
    "uid": "H-1197",
    "ta": "1197",
    "group": 1,
    "groupName": "Batang",
    "name": "Sulcus nervi radialis",
    "alias": "Alur saraf radial",
    "note": "N. radialis dan a. profunda brachii melintas dari medial ke lateral sambil turun di sisi posterior. Alurnya bisa sangat samar. Pilih Sorot area untuk menelusuri lintasan.",
    "synonyms": [],
    "normPos": [
      0.501,
      0.516,
      0.058
    ],
    "yaw": 205,
    "pitch": 0
  },
  {
    "globalIndex": 56,
    "bone": "H",
    "uid": "H-1190",
    "ta": "1190",
    "group": 1,
    "groupName": "Batang",
    "name": "Facies anteromedialis humeri",
    "alias": "Permukaan anteromedial",
    "note": "Bidang di antara margo anterior dan margo medialis. Bandingkan dengan permukaan anterolateral sambil memutar batang humerus.",
    "synonyms": [],
    "normPos": [
      0.647,
      0.404,
      0.421
    ],
    "yaw": 42,
    "pitch": 0
  },
  {
    "globalIndex": 57,
    "bone": "H",
    "uid": "H-1194",
    "ta": "1194",
    "group": 1,
    "groupName": "Batang",
    "name": "Margo lateralis humeri",
    "alias": "Tepi lateral",
    "note": "Tepi ini memisahkan permukaan anterolateral dari permukaan posterior. Ke distal, ikuti tepi ini hingga crista supracondylaris lateralis.",
    "synonyms": [],
    "normPos": [
      0.362,
      0.335,
      0.141
    ],
    "yaw": -96,
    "pitch": 0
  },
  {
    "globalIndex": 58,
    "bone": "H",
    "uid": "H-1198",
    "ta": "1198",
    "group": 1,
    "groupName": "Batang",
    "name": "Margo medialis humeri",
    "alias": "Tepi medial",
    "note": "Tepi ini memisahkan permukaan anteromedial dari permukaan posterior dan berlanjut ke crista supracondylaris medialis.",
    "synonyms": [],
    "normPos": [
      0.729,
      0.307,
      0.15
    ],
    "yaw": 96,
    "pitch": 0
  },
  {
    "globalIndex": 59,
    "bone": "H",
    "uid": "H-1195",
    "ta": "1195",
    "group": 2,
    "groupName": "Distal",
    "name": "Crista supracondylaris lateralis",
    "alias": "Krista suprakondilar lateral",
    "note": "Ikuti tepi lateral menuju epicondylus lateralis. M. brachioradialis dan m. extensor carpi radialis longus berasal di sepanjang krista ini.",
    "synonyms": [],
    "normPos": [
      0.134,
      0.115,
      0.396
    ],
    "yaw": -57,
    "pitch": 0
  },
  {
    "globalIndex": 60,
    "bone": "H",
    "uid": "H-1199",
    "ta": "1199",
    "group": 2,
    "groupName": "Distal",
    "name": "Crista supracondylaris medialis",
    "alias": "Krista suprakondilar medial",
    "note": "Tepi medial melebar ke arah epicondylus medialis dan memberi perlekatan pada septum intermuskular medial.",
    "synonyms": [],
    "normPos": [
      0.851,
      0.112,
      0.428
    ],
    "yaw": 53,
    "pitch": 0
  },
  {
    "globalIndex": 61,
    "bone": "H",
    "uid": "H-1207",
    "ta": "1207",
    "group": 2,
    "groupName": "Distal",
    "name": "Epicondylus medialis humeri",
    "alias": "Epikondilus medial",
    "note": "Epikondilus di sisi dalam siku menjadi tempat asal bersama sejumlah otot fleksor lengan bawah. Saraf ulnar lewat di belakangnya.",
    "synonyms": [],
    "normPos": [
      0.98,
      0.035,
      0.567
    ],
    "yaw": 30,
    "pitch": 2
  },
  {
    "globalIndex": 62,
    "bone": "H",
    "uid": "H-1209",
    "ta": "1209",
    "group": 2,
    "groupName": "Distal",
    "name": "Epicondylus lateralis humeri",
    "alias": "Epikondilus lateral",
    "note": "Teraba pada sisi lateral siku, di luar permukaan sendi capitulum. Menjadi tempat asal bersama sejumlah otot ekstensor.",
    "synonyms": [],
    "normPos": [
      0.02,
      0.03,
      0.575
    ],
    "yaw": -42,
    "pitch": 0
  },
  {
    "globalIndex": 63,
    "bone": "H",
    "uid": "H-1202",
    "ta": "1202",
    "group": 2,
    "groupName": "Distal",
    "name": "Capitulum humeri",
    "alias": "Permukaan sendi untuk radius",
    "note": "Bagian lateral kondilus yang membulat ke anterior dan inferior. Permukaan ini bersendi dengan fovea articularis capitis radii.",
    "synonyms": [],
    "normPos": [
      0.225,
      0.02,
      0.897
    ],
    "yaw": -7,
    "pitch": -8
  },
  {
    "globalIndex": 64,
    "bone": "H",
    "uid": "H-1203",
    "ta": "1203",
    "group": 2,
    "groupName": "Distal",
    "name": "Trochlea humeri",
    "alias": "Katrol humerus",
    "note": "Permukaan berbentuk katrol ini bersendi dengan incisura trochlearis ulnae. Perhatikan bibir medialnya yang menonjol lebih jauh ke distal.",
    "synonyms": [],
    "normPos": [
      0.606,
      0.02,
      0.787
    ],
    "yaw": 8,
    "pitch": -16
  },
  {
    "globalIndex": 65,
    "bone": "H",
    "uid": "H-1206",
    "ta": "1206",
    "group": 2,
    "groupName": "Distal",
    "name": "Fossa radialis",
    "alias": "Lekuk radial",
    "note": "Lekuk anterior di atas capitulum menerima bagian tepi kepala radius saat fleksi siku.",
    "synonyms": [],
    "normPos": [
      0.241,
      0.064,
      0.53
    ],
    "yaw": -3,
    "pitch": 8
  },
  {
    "globalIndex": 66,
    "bone": "H",
    "uid": "H-1205",
    "ta": "1205",
    "group": 2,
    "groupName": "Distal",
    "name": "Fossa coronoidea",
    "alias": "Lekuk koronoid",
    "note": "Lekuk anterior di atas trochlea menerima processus coronoideus ulnae saat fleksi siku.",
    "synonyms": [],
    "normPos": [
      0.561,
      0.061,
      0.469
    ],
    "yaw": 0,
    "pitch": 7
  },
  {
    "globalIndex": 67,
    "bone": "H",
    "uid": "H-1204",
    "ta": "1204",
    "group": 2,
    "groupName": "Distal",
    "name": "Fossa olecrani",
    "alias": "Lekuk olekranon",
    "note": "Lekuk besar di sisi posterior ujung distal. Olecranon ulnae masuk ke lekuk ini saat ekstensi siku.",
    "synonyms": [],
    "normPos": [
      0.561,
      0.066,
      0.398
    ],
    "yaw": 180,
    "pitch": 0
  },
  {
    "globalIndex": 68,
    "bone": "H",
    "uid": "H-1208",
    "ta": "1208",
    "group": 2,
    "groupName": "Distal",
    "name": "Sulcus nervi ulnaris",
    "alias": "Alur saraf ulnar",
    "note": "Telusuri alur di belakang epicondylus medialis. N. ulnaris berada di dekat permukaan kulit saat melintas di sini.",
    "synonyms": [],
    "normPos": [
      0.843,
      0.021,
      0.3
    ],
    "yaw": 163,
    "pitch": -3
  }
];

export const EPITOME_SHOULDER_69: ShoulderLandmark[] = [
  ...EPITOME_SCAPULA_27,
  ...EPITOME_CLAVICLE_15,
  ...EPITOME_HUMERUS_27,
];

export const EPITOME_FACETS_3: HumerusFacet[] = [
  {
    "index": 0,
    "ta": "1184",
    "name": "Tuberculum majus",
    "alias": "M. supraspinatus",
    "caption": "Faset superior",
    "note": "M. supraspinatus terutama berinsersi di bagian depan faset superior. Sebagian serat m. infraspinatus juga dapat mencapai faset ini.",
    "normPos": [
      0.272,
      0.98,
      0.563
    ],
    "yaw": -68,
    "pitch": 53
  },
  {
    "index": 1,
    "ta": "1184",
    "name": "Tuberculum majus",
    "alias": "M. infraspinatus",
    "caption": "Faset tengah",
    "note": "M. infraspinatus terutama berinsersi di faset tengah. Sebagian seratnya meluas ke faset superior.",
    "normPos": [
      0.266,
      0.98,
      0.127
    ],
    "yaw": -115,
    "pitch": 35
  },
  {
    "index": 2,
    "ta": "1184",
    "name": "Tuberculum majus",
    "alias": "M. teres minor",
    "caption": "Faset inferior",
    "note": "M. teres minor berinsersi pada faset inferior yang hampir tegak di sisi posterolateral tuberculum majus.",
    "normPos": [
      0.264,
      0.949,
      0.02
    ],
    "yaw": -131,
    "pitch": 3
  }
];

export const EPITOME_CLINICAL_CASES: EpitomeClinicalCase[] = [
  {
    "id": "AN-A1-C3-01",
    "i": 17,
    "level": "Sedang",
    "stem": "Seorang perempuan 31 tahun datang ke IGD setelah jatuh dengan lengan kanan terentang. Foto bahu memperlihatkan kepala humerus bergeser ke depan dari permukaan sendinya pada scapula.",
    "lead": "Permukaan scapula mana yang kehilangan kontak normal dengan kepala humerus?",
    "reason": "Pada sendi glenohumeral, kepala humerus yang cembung berhadapan dengan lekuk dangkal pada sudut lateral scapula.",
    "other": {
      "0": "Cekungan kostal ini menjadi tempat asal subscapularis.",
      "1": "Lekuk di atas spina menjadi tempat asal supraspinatus.",
      "2": "Lekuk di bawah spina menjadi tempat asal infraspinatus.",
      "13": "Faset pada acromion ini berhadapan dengan clavicula."
    },
    "refs": [
      "gh",
      "scap"
    ]
  },
  {
    "id": "AN-A1-C3-02",
    "i": 28,
    "level": "Dasar",
    "stem": "Seorang laki-laki 25 tahun mengalami nyeri di pangkal leher kanan setelah benturan saat bermain futsal. CT memperlihatkan pergeseran ujung medial clavicula terhadap manubrium sterni.",
    "lead": "Bidang clavicula mana yang normalnya menghadap takik pada manubrium?",
    "reason": "Faset sternal pada ujung medial clavicula menghadap incisura clavicularis pada manubrium. Diskus artikular memisahkan permukaan sendinya.",
    "other": {
      "29": "Jejak inferior ini menjadi tempat perlekatan ligamen kostoklavikular.",
      "31": "Alur bagian tengah menerima insersi subclavius.",
      "33": "Faset ini menghadap acromion di sisi lateral.",
      "35": "Tonjolan lateral ini menjadi perlekatan bagian konoid dari ligamen korakoklavikular."
    },
    "refs": [
      "sc",
      "clav"
    ]
  },
  {
    "id": "AN-A1-C3-03",
    "i": 33,
    "level": "Dasar",
    "stem": "Seorang mahasiswa 20 tahun jatuh dengan bahu kanan membentur lantai. Radiograf memperlihatkan celah yang melebar antara ujung lateral clavicula dan acromion.",
    "lead": "Bagian clavicula mana yang membentuk permukaan sendi di celah tersebut?",
    "reason": "Faset akromial di ujung lateral clavicula menghadap faset klavikular pada acromion. Keduanya membentuk sendi akromioklavikular.",
    "other": {
      "28": "Ujung medial menghadap sternum.",
      "30": "Batang berada di antara kedua ujung clavicula.",
      "35": "Bagian konoid ligamen korakoklavikular melekat pada tonjolan ini.",
      "36": "Bagian trapesoid ligamen itu melekat pada garis ini."
    },
    "refs": [
      "clav"
    ]
  },
  {
    "id": "AN-A2-C3-01",
    "i": 46,
    "level": "Sedang",
    "stem": "Seorang perempuan 42 tahun sulit memutar lengan kanan ke dalam setelah terpeleset. MRI memperlihatkan tendon subscapularis terlepas dari tempat insersi utamanya pada humerus.",
    "lead": "Bagian humerus mana yang perlu ditinjau pada model untuk menemukan insersi tersebut?",
    "reason": "Subscapularis berasal dari fossa subscapularis dan berinsersi terutama pada tuberkel kecil di sisi anterior humerus. Otot ini berperan dalam rotasi medial.",
    "other": {
      "43": "Leher anatomis membatasi permukaan sendi kepala humerus.",
      "45": "Tuberkel besar menerima tiga tendon lain pada manset rotator.",
      "47": "Tendon kepala panjang biceps melintas dalam alur ini.",
      "48": "Crista pada bibir lateral menjadi tempat insersi pectoralis major."
    },
    "refs": [
      "cuff",
      "pec",
      "hum"
    ]
  },
  {
    "id": "AN-A3-C4-01",
    "i": 11,
    "level": "Lanjut",
    "stem": "Seorang pemain voli 23 tahun mengalami kelemahan rotasi luar bahu kanan selama dua bulan. Elektromiografi menunjukkan denervasi infraspinatus dengan supraspinatus tetap normal. MRI menemukan kista di sisi posterior leher glenoid.",
    "lead": "Di lokasi mana saraf supraskapular paling mungkin tertekan setelah memberi cabang ke supraspinatus?",
    "reason": "Saraf menuju infraspinatus melewati takik spinoglenoid setelah cabang ke supraspinatus lepas. Gangguan di sini sesuai dengan denervasi selektif tersebut.",
    "other": {
      "6": "Kompresi di takik ini lebih proksimal dan dapat mengenai kedua otot.",
      "12": "Acromion membentuk atap bahu di sisi lateral.",
      "15": "Processus coracoideus menonjol ke anterior.",
      "19": "Tonjolan di bawah glenoid merupakan tempat asal kepala panjang triceps."
    },
    "refs": [
      "spin",
      "scap"
    ]
  },
  {
    "id": "AN-A3-C4-02",
    "i": 44,
    "level": "Sedang",
    "stem": "Seorang pria 55 tahun jatuh pada bahu kanan. Radiograf menunjukkan fraktur humerus proksimal tanpa dislokasi. Kontraksi deltoid lemah dan sensasi kulit di sisi lateral bahu menurun. Ekstensi pergelangan tangan baik.",
    "lead": "Fraktur di bagian mana paling sesuai dengan lintasan saraf yang terancam?",
    "reason": "Defisit deltoid dan sensasi lateral bahu mengarah ke nervus axillaris. Saraf ini mengitari leher bedah humerus di bawah kedua tuberkel.",
    "other": {
      "42": "Kepala humerus berhadapan dengan glenoid.",
      "43": "Leher anatomis berada tepat di batas kepala, lebih proksimal dari jalur saraf ini.",
      "45": "Tuberkel besar menerima tendon supraspinatus, infraspinatus, dan teres minor.",
      "47": "Alur anterior ini dilalui tendon kepala panjang biceps."
    },
    "refs": [
      "ax",
      "hum",
      "cuff"
    ]
  },
  {
    "id": "AN-A3-C4-03",
    "i": 55,
    "level": "Sedang",
    "stem": "Seorang pengendara 29 tahun mengalami fraktur pertengahan batang humerus kanan. Ia sulit mengekstensikan pergelangan dan jari tangan. Ekstensi siku relatif terjaga dan sensasi sela ibu jari–telunjuk di punggung tangan berkurang.",
    "lead": "Struktur tulang mana yang menjadi jalur saraf terkait di lokasi fraktur?",
    "reason": "Kelemahan ekstensor dengan gangguan sensasi dorsoradial mengarah ke nervus radialis. Pada batang humerus, saraf ini berjalan di alur posterior. Sebagian cabang triceps dapat tetap berfungsi.",
    "other": {
      "44": "Nervus axillaris melintasi leher bedah.",
      "47": "Tendon biceps melewati alur ini di humerus proksimal.",
      "53": "Tuberositas ini menerima insersi deltoid.",
      "68": "Alur ini berada di belakang epikondilus medial pada siku."
    },
    "refs": [
      "rad",
      "hum",
      "del"
    ]
  },
  {
    "id": "AN-A3-C4-04",
    "i": 68,
    "level": "Sedang",
    "stem": "Seorang pekerja 37 tahun sering merasakan kesemutan pada jari kelingking dan sisi ulnar jari manis kanan saat siku tertekuk. Ketukan di belakang epikondilus medial memicu keluhan. Ekstensi pergelangan tangan normal.",
    "lead": "Pada alur mana saraf terkait melintasi humerus di tempat ketukan itu?",
    "reason": "Distribusi sensorik dan lokasi provokasi mengarah ke nervus ulnaris, yang berjalan di alur posterior epikondilus medial sebelum memasuki lengan bawah.",
    "other": {
      "55": "Alur pada batang ini dilalui nervus radialis.",
      "65": "Cekungan ini berada di anterior, di atas capitulum.",
      "66": "Cekungan anterior ini menerima processus coronoideus ketika siku fleksi.",
      "67": "Cekungan posterior di atas trochlea menerima olecranon saat ekstensi."
    },
    "refs": [
      "uln",
      "ulnar",
      "hum"
    ]
  }
];

export const EPITOME_REFERENCES: Record<string, EpitomeReference> = {
  "ta": {
    "title": "FIPAT · Terminologia Anatomica, edisi kedua (2019), bagian II",
    "url": "https://cdn.dal.ca/content/dam/dalhousie/pdf/library/FIPAT/TA2/FIPAT-TA2-Part-2.pdf"
  },
  "scap": {
    "title": "StatPearls · Anatomy, Thorax, Scapula",
    "url": "https://www.ncbi.nlm.nih.gov/books/NBK538319/"
  },
  "clav": {
    "title": "StatPearls · Anatomy, Shoulder and Upper Limb, Clavicle",
    "url": "https://www.ncbi.nlm.nih.gov/books/NBK525990/"
  },
  "hum": {
    "title": "StatPearls · Anatomy, Shoulder and Upper Limb, Humerus",
    "url": "https://www.ncbi.nlm.nih.gov/books/NBK534821/"
  },
  "sc": {
    "title": "Sternoclavicular joint · EFORT Open Reviews",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6134528/"
  },
  "gh": {
    "title": "StatPearls · Glenohumeral Joint",
    "url": "https://www.ncbi.nlm.nih.gov/books/NBK537018/"
  },
  "spin": {
    "title": "Suprascapular nerve entrapment isolated to the spinoglenoid notch · J Shoulder Elbow Surg",
    "url": "https://pubmed.ncbi.nlm.nih.gov/23664748/"
  },
  "cuff": {
    "title": "StatPearls · Teres Minor Muscle dan manset rotator",
    "url": "https://www.ncbi.nlm.nih.gov/books/NBK513324/"
  },
  "ax": {
    "title": "StatPearls · Axillary Nerve Injury",
    "url": "https://www.ncbi.nlm.nih.gov/books/NBK539895/"
  },
  "del": {
    "title": "Anatomy and Deficiency of the Deltoid Muscle",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10984646/"
  },
  "pec": {
    "title": "Magnetic resonance imaging of pectoralis major injuries",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12496263/"
  },
  "rad": {
    "title": "StatPearls · Wrist Drop",
    "url": "https://www.ncbi.nlm.nih.gov/books/NBK532993/"
  },
  "uln": {
    "title": "StatPearls · Ulnar Nerve Entrapment",
    "url": "https://www.ncbi.nlm.nih.gov/books/NBK555929/"
  },
  "ulnar": {
    "title": "Ultrasound evaluation of the ulnar nerve in cubital tunnel syndrome",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13036381/"
  },
  "clav8": {
    "title": "Insertion sites of the muscles attached to the clavicle · BMC Musculoskeletal Disorders",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9983183/"
  },
  "cuff8": {
    "title": "Surgical Anatomy of the Rotator Cuff · Clinical Orthopaedics and Related Research",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC2505212/"
  }
};

export const EPITOME_MUSCLE_PATHS: TeachingMusclePath[] = [
  { muscle: 'M. subscapularis', originIndex: 0, insertionIndex: 46 },
  { muscle: 'M. supraspinatus', originIndex: 1, insertionIndex: 45, facetIndex: 0 },
  { muscle: 'M. infraspinatus', originIndex: 2, insertionIndex: 45, facetIndex: 1 },
  { muscle: 'M. pectoralis major', originIndex: 38, insertionIndex: 48 },
  { muscle: 'M. deltoideus', originIndex: 40, insertionIndex: 53 },
];

export const EPITOME_SHOULDER_COPY = {
  all: {
    title: 'Tiga tulang, dua sendi',
    description:
      'Pilih sendi untuk menelusuri permukaan yang berpasangan. Seret untuk memutar atau klik tulang untuk menyorotnya.',
  },
  AC: {
    title: 'Articulatio acromioclavicularis',
    description:
      'Faset akromial clavicula bertemu faset klavikular pada acromion scapulae. Pilih salah satu faset di bawah untuk melihat seluruh bidang sendinya.',
    surfaces: [
      { key: 'S' as const, label: 'Faset pada scapula', landmarkIndex: 13 },
      { key: 'C' as const, label: 'Faset pada clavicula', landmarkIndex: 33 },
    ],
    refKey: 'clav',
  },
  GH: {
    title: 'Articulatio glenohumeralis',
    description:
      'Caput humeri bersendi dengan fossa glenoidea scapulae. Amati perbedaan luas permukaan keduanya. Labrum dan kapsul tidak ditampilkan.',
    surfaces: [
      { key: 'S' as const, label: 'Fossa glenoidea', landmarkIndex: 17 },
      { key: 'H' as const, label: 'Caput humeri', landmarkIndex: 42 },
    ],
    refKey: 'gh',
  },
  SC: {
    title: 'Articulatio sternoclavicularis',
    description:
      'Ujung medial clavicula menghadap manubrium dan kartilago iga pertama. Diskus sendi tidak dimodelkan.',
    surfaces: [{ key: 'C' as const, label: 'Facies articularis sternalis', landmarkIndex: 28 }],
    refKey: 'sc',
  },
  bones: {
    C: {
      title: 'Clavicula dextra',
      subtitle: '15 penanda · 5 mode',
      tabs: ['Medial', 'Lateral', 'Otot'] as const,
      fullTabs: ['Ujung sternal dan korpus', 'Akromial', 'Perlekatan otot'] as const,
      description:
        'Ujung akromial bersendi dengan scapula. Ujung sternal menuju manubrium sterni, yang berada di luar tampilan ini.',
      help: 'Pelajari ujung sternal, korpus dan ujung akromial. Pada tab Otot, perhatikan perbedaan origo dan insersi. Pilih Superior atau Inferior untuk melihat lengkung ganda dan alur subklavius.',
      nodeName: 'right-clavicle',
      refKey: 'clav',
    },
    S: {
      title: 'Scapula dextra',
      subtitle: '27 penanda · 5 mode',
      tabs: ['Bilah', 'Prosesus', 'Insersi'] as const,
      fullTabs: ['Bilah', 'Prosesus dan glenoid', 'Insersi otot'] as const,
      description:
        'Spina scapulae membagi permukaan posterior. Acromion bersendi dengan clavicula, sedangkan fossa glenoidea menerima caput humeri.',
      help: 'Mulai dari Bilah, lalu Prosesus dan Insersi. Pilih titik atau nama untuk melihat sorotan. Enam insersi ditandai mengikuti permukaan tulang.',
      nodeName: 'right-scapula',
      refKey: 'scap',
    },
    H: {
      title: 'Humerus dexter',
      subtitle: '27 penanda · 5 mode',
      tabs: ['Proksimal', 'Batang', 'Distal'] as const,
      fullTabs: ['Proksimal', 'Batang', 'Distal'] as const,
      description:
        'Caput humeri menghadap ke medial, superior dan sedikit posterior. Tulang ini bersendi dengan scapula tanpa bersendi langsung dengan clavicula.',
      help: 'Pilih nama atau titik untuk menjelajahi struktur. Tiga faset insersi manset rotator ada di bawah Tuberculum majus.',
      nodeName: 'right-humerus',
      refKey: 'hum',
    },
  },
};

export const EPITOME_PRACTICE_MODES = [
  {
    id: 'explore' as const,
    title: 'Explore',
    summary: 'Pelajari model dan tempat perlekatan otot.',
    badge: '69 struktur · 3 soal penutup',
    help: 'Pilih nama atau titik untuk menjelajahi struktur. Tiga faset ada di bawah Tuberculum majus. Setelah belajar, jawab soal penutup per bagian.',
  },
  {
    id: 'identify' as const,
    title: 'Identify',
    summary: 'Kenali nama struktur yang disorot.',
    badge: 'Tanpa batas waktu · Pilihan ganda Latin',
    help: 'Perhatikan petunjuk anatomi dan sorotan pada model. Pilih satu nama Latin dari empat pilihan. Sesudah menjawab, baca pembahasan dan periksa kembali letaknya.',
  },
  {
    id: 'find' as const,
    title: 'Find It',
    summary: 'Tunjuk langsung letak struktur pada bagian tulang.',
    badge: 'Tanpa batas waktu · Pencocokan lokasi',
    help: 'Cari nama struktur yang diminta, tentukan tulang & bagian yang tepat, lalu kunci jawaban.',
  },
  {
    id: 'challenge' as const,
    title: 'Challenge',
    summary: 'Uji ketepatan dan kecepatan identifikasi.',
    badge: '15 detik per soal · Rentetan benar',
    help: 'Pilih nama Latin sebelum waktu tiap soal habis. Waktu dimulai ketika soal terbuka dan berhenti saat pembahasan. Kehabisan waktu dihitung sebagai soal kosong.',
  },
  {
    id: 'ospe' as const,
    title: 'OSPE Simulation',
    summary: 'Ikuti simulasi ujian praktikum 3 stasiun.',
    badge: '3 stasiun · 30 detik/tugas · Pilihan + Tunjuk + Isian',
    help: 'Tiga stasiun memadukan identifikasi pilihan ganda, penunjukan lokasi, dan isian nama Latin lengkap. Jawaban yang dikunci tidak bisa diubah. Pembahasan tersedia setelah stasiun terakhir.',
  },
];

// Fast reverse lookup: GLB node name -> EpitomeBone
const NODE_TO_BONE = new Map<string, EpitomeBone>();
for (const bone of EPITOME_BONES) {
  for (const n of bone.nodes) {
    NODE_TO_BONE.set(n, bone);
  }
}

export function findEpitomeBoneByNode(nodeName: string): EpitomeBone | null {
  return NODE_TO_BONE.get(nodeName) || null;
}

export function getBonesByRegion(regionIndex: number): EpitomeBone[] {
  return EPITOME_BONES.filter((b) => b.r === regionIndex);
}

export function getBoneSubgroups(regionIndex: number): Array<{ group: string; bones: EpitomeBone[] }> {
  const list = getBonesByRegion(regionIndex);
  const map = new Map<string, EpitomeBone[]>();
  for (const b of list) {
    const arr = map.get(b.g) || [];
    arr.push(b);
    map.set(b.g, arr);
  }
  return Array.from(map.entries()).map(([group, bones]) => ({ group, bones }));
}
