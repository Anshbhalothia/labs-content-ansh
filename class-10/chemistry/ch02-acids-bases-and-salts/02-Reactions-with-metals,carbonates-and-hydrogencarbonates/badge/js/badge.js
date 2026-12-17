BADGE.create({
    title: "REACTIONS OF ACIDS WITH METALS, CARBONATES AND METAL HYDROGEN CARBONATES",
    chapter: 2,
    topic: 2,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Reactions of Acids",
        "Metals, Carbonates and Hydrogen Carbonates"
    ],
    formula: "ACID · SALT · GAS",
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
            [C-108, C+35],
            [C+108, C+35]
        ], p.pos, 7);

        // Metal piece
        H.sphere(C-55, C+10, 25, -1);

        // Gas bubbles
        H.sphere(C+35, C-45, 12, 1);
        H.sphere(C+70, C-85, 9, 1);
        H.sphere(C+15, C-105, 7, 1);

        // Reaction arrow
        H.arrow(
            C-145, C-125,
            C+115, C-125,
            p.pos, 10
        );
    }
});