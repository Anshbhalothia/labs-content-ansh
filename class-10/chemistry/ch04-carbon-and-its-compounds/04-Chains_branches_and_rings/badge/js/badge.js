BADGE.create({
    title: "Chains, Branches and Rings",
    chapter: 4,
    topic: 4,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Chains, Branches and Rings",
        "Straight · Branched · Cyclic"
    ],
    formula: "CARBON CHAIN STRUCTURES",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Straight-chain structure: Butane (C4H10)
        H.line([
            [C-135, C-65],
            [C-75, C-65],
            [C-15, C-65],
            [C+45, C-65]
        ], p.pos, 7);

        H.sphere(C-135, C-65, 20, -1);
        H.sphere(C-75, C-65, 20, -1);
        H.sphere(C-15, C-65, 20, -1);
        H.sphere(C+45, C-65, 20, -1);

        // Branched-chain structure: Isobutane (C4H10)
        H.line([
            [C-35, C+20],
            [C+25, C+20],
            [C+85, C+20]
        ], p.pos, 7);

        H.line([
            [C+25, C+20],
            [C+25, C+80]
        ], p.line, 7);

        H.sphere(C-35, C+20, 20, -1);
        H.sphere(C+25, C+20, 20, -1);
        H.sphere(C+85, C+20, 20, -1);
        H.sphere(C+25, C+80, 20, -1);

        // Cyclic structure: Cyclohexane (C6H12)
        var points = [
            [C-85, C+145],
            [C-55, C+95],
            [C+5, C+95],
            [C+35, C+145],
            [C+5, C+195],
            [C-55, C+195]
        ];

        // Connect carbon atoms into a ring
        H.line([
            points[0],
            points[1],
            points[2],
            points[3],
            points[4],
            points[5],
            points[0]
        ], p.pos, 7);

        // Carbon atoms around the ring
        for (var i = 0; i < points.length; i++) {
            H.sphere(points[i][0], points[i][1], 17, -1);
        }
    }
});