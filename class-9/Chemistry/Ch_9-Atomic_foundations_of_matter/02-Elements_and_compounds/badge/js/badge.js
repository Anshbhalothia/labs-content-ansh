
BADGE.create({
    title: "Elements and Compounds",
    chapter: 9,
    topic: 2,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "Elements and",
        "Compounds"
    ],
    formula: "H₂ · O₂ · H₂O · CO₂",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central compound molecule
        H.sphere(C, C, 20, 1);

        // Atoms of different elements
        H.sphere(C-45, C-35, 15, -1);
        H.sphere(C+45, C-35, 15, -1);
        H.sphere(C, C+50, 15, 1);

        // Chemical bonds
        H.line([
            [C, C],
            [C-45, C-35]
        ], p.line, 4);

        H.line([
            [C, C],
            [C+45, C-35]
        ], p.line, 4);

        H.line([
            [C, C],
            [C, C+50]
        ], p.line, 4);

        // Separate element particles
        H.sphere(C-125, C-100, 13, 1);
        H.sphere(C-95, C-100, 13, 1);

        H.sphere(C+95, C+100, 13, -1);
        H.sphere(C+125, C+100, 13, -1);

        // Compound connection indicators
        H.line([
            [C-105, C-90],
            [C-65, C-50]
        ], p.pos, 4);

        H.line([
            [C+105, C+90],
            [C+65, C+55]
        ], p.pos, 4);
    }
});
