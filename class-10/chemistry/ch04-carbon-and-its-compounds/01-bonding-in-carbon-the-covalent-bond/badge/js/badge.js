
BADGE.create({
    title: "Bonding in Carbon - the Covalent Bond",
    chapter: 4,
    topic: 1,
    class: 10,
    subject: "Chemistry",
    backLines: ["Bonding in Carbon - the Covalent Bond"],
    formula: "NEUTRAL · CLASS 10",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Four covalent bonds
        H.line([[C, C], [C-75, C-65]], p.pos, 8);
        H.line([[C, C], [C+75, C-65]], p.pos, 8);
        H.line([[C, C], [C-75, C+65]], p.pos, 8);
        H.line([[C, C], [C+75, C+65]], p.pos, 8);

        // Central carbon atom
        H.sphere(C, C, 29, -1);

        // Four hydrogen atoms
        H.sphere(C-75, C-65, 19, -1);
        H.sphere(C+75, C-65, 19, -1);
        H.sphere(C-75, C+65, 19, -1);
        H.sphere(C+75, C+65, 19, -1);

        // Shared electron pair indicators
        H.sphere(C-35, C-30, 5, -1);
        H.sphere(C+35, C-30, 5, -1);
        H.sphere(C-35, C+30, 5, -1);
        H.sphere(C+35, C+30, 5, -1);
    }
});
