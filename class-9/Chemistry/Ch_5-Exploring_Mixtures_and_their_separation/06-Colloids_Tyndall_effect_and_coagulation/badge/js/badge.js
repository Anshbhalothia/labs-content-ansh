
BADGE.create({
    title: "Colloids, Tyndall Effect and Coagulation",
    chapter: 5,
    topic: 6,
    class: 9,
    subject: "Chemistry",
    backLines: [
        "Colloids and Tyndall Effect",
        "Light Scattering and Coagulation"
    ],
    formula: "COLLOIDS · LIGHT · COAGULATION",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Colloidal mixture container
        H.line([
            [C-145, C-100],
            [C-145, C+100],
            [C-25, C+100],
            [C-25, C-100]
        ], p.line, 6);

        // Dispersed colloidal particles
        H.sphere(C-115, C-65, 10, -1);
        H.sphere(C-75, C-40, 10, 1);
        H.sphere(C-115, C+5, 10, -1);
        H.sphere(C-65, C+35, 10, 1);
        H.sphere(C-100, C+70, 10, -1);

        // Incident light beam
        H.line([
            [C+5, C-65],
            [C+85, C+15]
        ], p.pos, 7);

        // Scattered light rays (Tyndall effect)
        H.line([
            [C+45, C-15],
            [C+100, C-70]
        ], p.line, 5);

        H.line([
            [C+45, C-15],
            [C+120, C-15]
        ], p.line, 5);

        H.line([
            [C+45, C-15],
            [C+100, C+45]
        ], p.line, 5);

        // Coagulated particles
        H.line([
            [C+135, C+65],
            [C+135, C+105],
            [C+195, C+105],
            [C+195, C+65]
        ], p.line, 6);

        H.sphere(C+150, C+80, 13, -1);
        H.sphere(C+175, C+80, 13, -1);
        H.sphere(C+160, C+60, 13, 1);
    }
});
