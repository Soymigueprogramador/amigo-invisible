import { describe, it, expect } from "vitest";
import { generateDraw } from "./drawService";

const createParticipants = (couples = []) => {
    const participants = [
        { id: "1", nombre: "Miguel", telefono: "111", parejaId: null },
        { id: "2", nombre: "Laura", telefono: "222", parejaId: null },
        { id: "3", nombre: "Juan", telefono: "333", parejaId: null },
        { id: "4", nombre: "Maria", telefono: "444", parejaId: null },
        { id: "5", nombre: "Pedro", telefono: "555", parejaId: null },
        { id: "6", nombre: "Ana", telefono: "666", parejaId: null },
    ];

    couples.forEach(([firstId, secondId]) => {
        const first = participants.find((p) => p.id === firstId);
        const second = participants.find((p) => p.id === secondId);

        first.parejaId = secondId;
        second.parejaId = firstId;
    });

    return participants;
};

const createLargeGroup = (total, coupleCount) => {
    const participants = Array.from({ length: total }, (_, index) => ({
        id: String(index + 1),
        nombre: `Participante ${index + 1}`,
        telefono: String(1000 + index),
        parejaId: null,
    }));

    for (let i = 0; i < coupleCount * 2; i += 2) {
        participants[i].parejaId = participants[i + 1].id;
        participants[i + 1].parejaId = participants[i].id;
    }

    return participants;
};

describe("Motor de sorteo", () => {
    it("debe generar un sorteo válido sin parejas", () => {
        const participants = createParticipants();

        const result = generateDraw(participants);

        expect(result.success).toBe(true);
        expect(result.assignments).toHaveLength(6);
    });

    it("no debe permitir que alguien se regale a sí mismo", () => {
        const participants = createParticipants();

        const result = generateDraw(participants);

        result.assignments.forEach((assignment) => {
            expect(assignment.giverId).not.toBe(assignment.recipientId);
        });
    });

    it("no debe permitir regalos entre parejas", () => {
        const participants = createParticipants([
            ["1", "2"],
            ["3", "4"],
        ]);

        const result = generateDraw(participants);

        expect(result.success).toBe(true);

        result.assignments.forEach((assignment) => {
            const giver = participants.find(
                (p) => p.id === assignment.giverId
            );

            expect(giver.parejaId).not.toBe(assignment.recipientId);
        });
    });

    it("cada participante debe recibir exactamente un regalo", () => {
        const participants = createParticipants();

        const result = generateDraw(participants);

        const recipients = result.assignments.map(
            (assignment) => assignment.recipientId
        );

        expect(new Set(recipients).size).toBe(6);
    });

    it("debe rechazar un sorteo con menos de dos participantes", () => {
        const result = generateDraw([
            { id: "1", nombre: "Miguel", telefono: "111", parejaId: null },
        ]);

        expect(result.success).toBe(false);
        expect(result.assignments).toHaveLength(0);
    });

    it("debe detectar relaciones de pareja inválidas", () => {
        const participants = createParticipants();

        participants[0].parejaId = "2";

        const result = generateDraw(participants);

        expect(result.success).toBe(false);
    });

    it("debe detectar identificadores duplicados", () => {
        const participants = createParticipants();

        participants[1].id = participants[0].id;

        const result = generateDraw(participants);

        expect(result.success).toBe(false);
    });

    it("debe detectar una configuración imposible", () => {
        const participants = [
            { id: "1", nombre: "A", telefono: "111", parejaId: "2" },
            { id: "2", nombre: "B", telefono: "222", parejaId: "1" },
        ];

        const result = generateDraw(participants);

        expect(result.success).toBe(false);
        expect(result.assignments).toHaveLength(0);
    });

    it("debe generar un sorteo válido con 10 participantes y 3 parejas", () => {
        const participants = createLargeGroup(10, 3);
        const result = generateDraw(participants);

        expect(result.success).toBe(true);
        expect(result.assignments).toHaveLength(10);
    });

    it("debe generar un sorteo válido con 20 participantes y 5 parejas", () => {
        const participants = createLargeGroup(20, 5);
        const result = generateDraw(participants);

        expect(result.success).toBe(true);
        expect(result.assignments).toHaveLength(20);
    });

    it("debe generar un sorteo válido con 50 participantes y 10 parejas", () => {
        const participants = createLargeGroup(50, 10);
        const result = generateDraw(participants);

        expect(result.success).toBe(true);
        expect(result.assignments).toHaveLength(50);

        const recipients = result.assignments.map(
            (assignment) => assignment.recipientId
        );

        expect(new Set(recipients).size).toBe(50);
    });
});