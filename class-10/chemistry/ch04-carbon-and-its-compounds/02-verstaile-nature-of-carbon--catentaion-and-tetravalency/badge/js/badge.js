
BADGE.create({
    title: "Versatile Nature of Carbon",
    chapter: 4,
    topic: 2,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Versatile Nature of Carbon",
        "Catenation and Tetravalency"
    ],
    formula: "CATENATION · TETRAVALENCY",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Carbon-carbon connecting bonds
        H.line([[C, C], [C-75, C-65]], p.pos, 9);
        H.line([[C, C], [C+75, C-65]], p.pos, 9);
        H.line([[C, C], [C-75, C+65]], p.pos, 9);
        H.line([[C, C], [C+75, C+65]], p.pos, 9);

        // Additional carbon chain connections
        H.line([[C-75, C-65], [C-115, C-105]], p.line, 7);
        H.line([[C+75, C-65], [C+115, C-105]], p.line, 7);
        H.line([[C-75, C+65], [C-115, C+105]], p.line, 7);
        H.line([[C+75, C+65], [C+115, C+105]], p.line, 7);

        // Central carbon atom
        H.sphere(C, C, 30, -1);

        // Four surrounding carbon atoms
        H.sphere(C-75, C-65, 22, -1);
        H.sphere(C+75, C-65, 22, -1);
        H.sphere(C-75, C+65, 22, -1);
        H.sphere(C+75, C+65, 22, -1);

        // Outer carbon chain atoms
        H.sphere(C-115, C-105, 15, -1);
        H.sphere(C+115, C-105, 15, -1);
        H.sphere(C-115, C+105, 15, -1);
        H.sphere(C+115, C+105, 15, -1);
    }
});
