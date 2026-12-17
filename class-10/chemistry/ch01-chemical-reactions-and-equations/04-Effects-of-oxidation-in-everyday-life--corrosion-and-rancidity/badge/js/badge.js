BADGE.create({
    title: "Corrosion and Rancidity",
    chapter: 1,
    topic: 2,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Corrosion and Rancidity",
        "Oxidation in Everyday Life"
    ],
    formula: "RUSTING · RANCIDITY · PREVENTION",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Oxygen molecule (O₂) from the air
        H.line([[C-18, C-105], [C+18, C-105]], p.line, 8);
        H.sphere(C-24, C-105, 22, -1);
        H.sphere(C+24, C-105, 22, -1);

        // Oxygen attacks both the metal and the food
        H.arrow(C-20, C-70, C-95, C-15, p.pos, 10);
        H.arrow(C+20, C-70, C+95, C-15, p.pos, 10);

        // Corrosion: iron nail with rust patches
        H.line([[C-135, C+15], [C-85, C+115]], p.line, 18);
        H.line([[C-160, C+28], [C-110, C+3]], p.line, 12);
        H.sphere(C-121, C+44, 13, 1);
        H.sphere(C-105, C+78, 10, 1);
        H.sphere(C-91, C+101, 8, 1);

        // Rancidity: fat chain with a C=C double bond
        H.line([[C+40, C+80], [C+70, C+45], [C+110, C+45], [C+140, C+80], [C+165, C+55]], p.line, 7);
        H.line([[C+74, C+58], [C+106, C+58]], p.line, 5);
        H.sphere(C+40, C+80, 12, 1);
        H.sphere(C+70, C+45, 12, 1);
        H.sphere(C+110, C+45, 12, 1);
        H.sphere(C+140, C+80, 12, 1);
        H.sphere(C+165, C+55, 12, 1);
    }
});