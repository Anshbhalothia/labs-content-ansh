BADGE.create({
    title: "Homologous Series",
    chapter: 4,
    topic: 5,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Homologous Series",
        "Common Formula · CH2 Difference",
        "Similar Chemical Properties"
    ],
    formula: "CH4 → C2H6 → C3H8 → C4H10",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Methane (CH4)
        H.sphere(C-115, C-65, 22, -1);

        H.line([
            [C-115, C-65],
            [C-145, C-105]
        ], p.line, 5);

        H.line([
            [C-115, C-65],
            [C-85, C-105]
        ], p.line, 5);

        // Ethane (C2H6)
        H.line([
            [C-25, C-65],
            [C+25, C-65]
        ], p.pos, 7);

        H.sphere(C-25, C-65, 22, -1);
        H.sphere(C+25, C-65, 22, -1);

        // Propane (C3H8)
        H.line([
            [C-105, C+35],
            [C-55, C+35],
            [C-5, C+35]
        ], p.pos, 7);

        H.sphere(C-105, C+35, 19, -1);
        H.sphere(C-55, C+35, 19, -1);
        H.sphere(C-5, C+35, 19, -1);

        // Butane (C4H10)
        H.line([
            [C+55, C+35],
            [C+95, C+35],
            [C+135, C+35],
            [C+175, C+35]
        ], p.pos, 7);

        H.sphere(C+55, C+35, 17, -1);
        H.sphere(C+95, C+35, 17, -1);
        H.sphere(C+135, C+35, 17, -1);
        H.sphere(C+175, C+35, 17, -1);

        // CH2 repeating-unit concept
        H.line([
            [C-65, C+125],
            [C+65, C+125]
        ], p.line, 6);

        H.sphere(C-65, C+125, 24, 1);
        H.sphere(C+65, C+125, 24, 1);

        // Arrows showing progression in the series
        H.arrow(C-75, C-5, C-75, C+5, p.pos, 6);
        H.arrow(C+75, C-5, C+75, C+5, p.pos, 6);
    }
});