BADGE.create({
    title: "Oxidation and Reduction",
    chapter: 1,
    topic: 1,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Oxidation and Reduction",
        "Electron Transfer"
    ],
    formula: "OXIDATION · REDUCTION · REDOX",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Electron-transfer direction
        H.arrow(C-130, C+10, C+130, C+10, p.pos, 12);

        // Oxidised atom (loses electrons)
        H.sphere(C-150, C-45, 34, 1);
        H.sphere(C-90, C-45, 12, -1);
        H.sphere(C-70, C-45, 12, -1);

        // Reduced atom (gains electrons)
        H.sphere(C+145, C-45, 34, 1);
        H.sphere(C+105, C-45, 12, -1);

        // Oxidation / reduction labels
        H.line([[C-150, C+70], [C-150, C+120]], p.line, 5);
        H.line([[C+145, C+70], [C+145, C+120]], p.line, 5);
    }
});