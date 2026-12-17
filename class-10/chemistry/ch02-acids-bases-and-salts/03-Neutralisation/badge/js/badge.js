BADGE.create({
    title: "NEUTRALISATION",
    chapter: 2,
    topic: 3,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Neutralisation",
        "Reaction Between Acids and Bases"
    ],
    formula: "ACID + BASE → SALT + WATER",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Reaction vessel
        H.line([
            [C-120, C-100],
            [C-120, C+95],
            [C+120, C+95],
            [C+120, C-100]
        ], p.line, 8);

        // Acid solution
        H.line([
            [C-108, C+30],
            [C+108, C+30]
        ], p.pos, 7);

        // Acid particle (H+)
        H.sphere(C-55, C-5, 22, -1);

        // Base particle (OH-)
        H.sphere(C+55, C-5, 22, 1);

        // Neutral water formation
        H.arrow(
            C-25, C-5,
            C+25, C-5,
            p.pos, 9
        );

        // Water molecule
        H.sphere(C, C-75, 17, -1);

        // Salt particles
        H.sphere(C-65, C+65, 11, 1);
        H.sphere(C+65, C+65, 11, -1);
    }
});