
BADGE.create({
    title: "Subatomic Particles: Electron, Proton and Neutron",
    chapter: 8,
    topic: 2,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "Subatomic Particles:",
        "Electron, Proton and Neutron"
    ],
    formula: "e⁻ · p⁺ · n⁰",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central nucleus
        H.sphere(C, C, 27, 1);

        // Protons
        H.sphere(C-13, C-9, 10, 1);
        H.sphere(C+12, C+9, 10, 1);

        // Neutrons
        H.sphere(C+13, C-11, 10, -1);
        H.sphere(C-12, C+11, 10, -1);

        // Electron orbit
        H.line([
            [C-85, C],
            [C-60, C-60],
            [C, C-85],
            [C+60, C-60],
            [C+85, C],
            [C+60, C+60],
            [C, C+85],
            [C-60, C+60],
            [C-85, C]
        ], p.line, 4);

        // Electrons
        H.sphere(C-85, C, 10, -1);
        H.sphere(C+85, C, 10, -1);
        H.sphere(C, C-85, 10, -1);
        H.sphere(C, C+85, 10, -1);

        // Particle indicators
        H.sphere(C-145, C-100, 12, 1);
        H.sphere(C+145, C-100, 12, -1);
        H.sphere(C+145, C+100, 12, -1);

        // Connecting lines
        H.line([
            [C-130, C-100],
            [C-95, C-65]
        ], p.pos, 4);

        H.line([
            [C+130, C-100],
            [C+95, C-65]
        ], p.pos, 4);
    }
});
