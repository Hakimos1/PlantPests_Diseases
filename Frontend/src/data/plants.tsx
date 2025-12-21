export type Plant = {
    id: string;
    name: string;
    scientificName?: string;
    commonIssues?: string[];
};

export const PLANTS: Plant[] = [
    { id: "tomato", name: "Tomato", scientificName: "Solanum lycopersicum", commonIssues: ["Late blight", "Early blight"] },
    { id: "cucumber", name: "Cucumber", scientificName: "Cucumis sativus", commonIssues: ["Powdery mildew"] },
    { id: "pepper", name: "Pepper", scientificName: "Capsicum annuum", commonIssues: ["Aphids", "Blossom end rot"] },
];

export const PLANTS_BY_ID = Object.fromEntries(PLANTS.map(p => [p.id, p])) as Record<string, Plant>;