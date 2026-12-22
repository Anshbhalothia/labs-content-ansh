
BADGE.create({
    title: "Chemical Symbols and Formulae",
    chapter: 9,
    topic: 4,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "Chemical Symbols",
        "and Formulae"
    ],
    formula: "H₂O · CO₂ · NaCl",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central oxygen atom
        H.sphere(C, C, 23, 1);

        // Hydrogen atoms
        H.sphere(C-55, C-35, 16, -1);
        H.sphere(C+55, C-35, 16, -1);

        // Chemical bonds
        H.line([
            [C, C],
            [C-55, C-35]
        ], p.line, 5);

        H.line([
            [C, C],
            [C+55, C-35]
        ], p.line, 5);

        // Additional chemical particles
        H.sphere(C-125, C-100, 13, 1);
        H.sphere(C+125, C-100, 13, -1);
        H.sphere(C-125, C+100, 13, -1);
        H.sphere(C+125, C+100, 13, 1);

        // Formula connection indicators
        H.line([
            [C-115, C-90],
            [C-75, C-55]
        ], p.pos, 4);

        H.line([
            [C+115, C-90],
            [C+75, C-55]
        ], p.pos, 4);

        H.line([
            [C-115, C+90],
            [C-75, C+55]
        ], p.pos, 4);

        H.line([
            [C+115, C+90],
            [C+75, C+55]
        ], p.pos, 4);
    }
});
