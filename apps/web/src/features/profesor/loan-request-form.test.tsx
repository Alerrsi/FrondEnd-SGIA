import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { ApiRequestError } from "@sgia/api-client";

import { LoanRequestForm } from "./components/loan-request-form";

const mutateAsync = vi.fn();
const locationsSpy = vi.fn();
const productsSpy = vi.fn();

vi.mock("@/features/auth/context/auth-context", () => ({
  useAuth: () => ({
    user: { id: 5, nombre: "Ana Docente", rol: "PRO-01", storeroom_id: 1 },
  }),
}));

vi.mock("@sgia/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@sgia/api-client")>()),
  useCreatePrestamo: () => ({ mutateAsync, isPending: false }),
  useCareers: () => ({
    data: {
      data: [
        { id: 3, name: "Informática", code: "ISD", storeroom_id: 1 },
        { id: 4, name: "Diseño Digital y Web", code: "DDW", storeroom_id: 2 },
      ],
    },
  }),
  useStorerooms: () => ({
    data: {
      data: [
        { id: 1, name: "Pañol Temuco" },
        { id: 2, name: "Pañol Norte" },
      ],
    },
  }),
  useLocation: () => ({ data: undefined }),
  useLocations: (params: unknown) => {
    locationsSpy(params);
    return {
      data: {
        data: [
          { id: 12, nombre: "Laboratorio 3", tipo: "sala" },
          { id: 13, nombre: "Taller 1", tipo: "taller" },
          { id: 14, nombre: "Bodega central", tipo: "bodega" },
        ],
      },
    };
  },
  useProducts: (params: unknown) => {
    productsSpy(params);
    return {
      data: {
        data: [
          {
            id: 45,
            nombre: "Cable UTP",
            barcode: "INS-1",
            stock: 10,
            available_in_storeroom: 10,
          },
          {
            id: 46,
            nombre: "Switch",
            barcode: "EQ-2",
            stock: 8,
            available_in_storeroom: 0,
          },
        ],
      },
      isLoading: false,
      isError: false,
    };
  },
}));

async function pickRoom(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByLabelText("Sala de la clase"));
  await user.click(screen.getByRole("option", { name }));
}

function renderForm() {
  return render(
    <MemoryRouter initialEntries={["/profesor/catalogo"]}>
      <Routes>
        <Route path="/profesor/catalogo" element={<LoanRequestForm />} />
        <Route
          path="/profesor/solicitudes"
          element={<div>Pantalla solicitudes</div>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("LoanRequestForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mutateAsync.mockResolvedValue({ id: 9, codigo: "REM-2026-ABC123" });
  });

  it("muestra al profesor de solo lectura y el pañol por defecto", () => {
    renderForm();
    expect((screen.getByLabelText("Profesor") as HTMLInputElement).value).toBe(
      "Ana Docente",
    );
    expect(
      (screen.getByLabelText("Pañol a solicitar") as HTMLSelectElement).value,
    ).toBe("1");
  });

  it("el catálogo deshabilita lo sin existencias en el pañol y la sala excluye bodegas", async () => {
    const user = userEvent.setup();
    renderForm();
    expect(screen.getByText("Cable UTP")).toBeDefined();
    expect(screen.getByText(/Sin existencias en este pañol/)).toBeDefined();
    expect(
      (
        screen.getByRole("button", {
          name: "Agregar Switch",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    await user.click(screen.getByLabelText("Sala de la clase"));
    expect(screen.getByRole("option", { name: "Laboratorio 3" })).toBeDefined();
    expect(screen.getByRole("option", { name: "Taller 1" })).toBeDefined();
    expect(screen.queryByRole("option", { name: "Bodega central" })).toBeNull();
  });

  it("busca la sala por lo que se escribe, en toda la sede", async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText("Sala de la clase"), "lab");
    await waitFor(() =>
      expect(locationsSpy).toHaveBeenLastCalledWith({ search: "lab", per_page: 20 }),
    );
    await user.keyboard("{Enter}");
    expect((screen.getByLabelText("Sala de la clase") as HTMLInputElement).value).toBe("Laboratorio 3");
  });

  it("pide los productos con el pañol elegido y no ofrece existencias sin pañol", async () => {
    const user = userEvent.setup();
    renderForm();
    expect(productsSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ storeroom_id: 1 }),
    );
    await user.selectOptions(screen.getByLabelText("Pañol a solicitar"), "");
    expect(
      screen.getByText("Elige un pañol para ver sus existencias."),
    ).toBeDefined();
    expect(
      (
        screen.getByRole("button", {
          name: "Agregar Cable UTP",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });

  it("no envía y muestra los errores si faltan datos", async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole("button", { name: /enviar solicitud/i }));

    expect(await screen.findByText("Selecciona la carrera.")).toBeDefined();
    expect(screen.getByText("Indica la asignatura.")).toBeDefined();
    expect(screen.getByText("Selecciona la sala de la clase.")).toBeDefined();
    expect(screen.getByText("Agrega al menos un insumo.")).toBeDefined();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("valida la hora de término y la cantidad máxima", async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole("button", { name: "Agregar Cable UTP" }));
    await user.clear(screen.getByLabelText("Cantidad de Cable UTP"));
    await user.type(screen.getByLabelText("Cantidad de Cable UTP"), "11");
    await user.type(screen.getByLabelText("Hora inicio"), "10:00");
    await user.type(screen.getByLabelText("Hora término"), "09:00");
    await user.click(screen.getByRole("button", { name: /enviar solicitud/i }));

    expect(
      await screen.findByText(
        "La hora de término debe ser posterior a la de inicio.",
      ),
    ).toBeDefined();
    expect(screen.getByText("Solo hay 10 disponibles.")).toBeDefined();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("envía la solicitud completa y vuelve a Mis solicitudes", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.selectOptions(screen.getByLabelText("Carrera"), "3");
    await user.type(screen.getByLabelText("Asignatura"), "Redes");
    await user.type(screen.getByLabelText("Hora inicio"), "08:30");
    await user.type(screen.getByLabelText("Hora término"), "10:00");
    await pickRoom(user, "Laboratorio 3");
    await user.click(screen.getByRole("button", { name: "Agregar Cable UTP" }));
    await user.clear(screen.getByLabelText("Cantidad de Cable UTP"));
    await user.type(screen.getByLabelText("Cantidad de Cable UTP"), "3");
    await user.click(screen.getByRole("button", { name: /enviar solicitud/i }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    expect(mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        career_id: 3,
        subject: "Redes",
        start_time: "08:30",
        end_time: "10:00",
        storeroom_id: 1,
        location_id: 12,
        items: [{ product_id: 45, quantity: 3 }],
      }),
    );
    expect(await screen.findByText("Pantalla solicitudes")).toBeDefined();
  });

  it("al elegir la carrera rellena el pañol de su área", async () => {
    const user = userEvent.setup();
    renderForm();
    const storeroom = screen.getByLabelText("Pañol a solicitar") as HTMLSelectElement;
    await user.selectOptions(screen.getByLabelText("Carrera"), "4");
    expect(storeroom.value).toBe("2");
    expect(screen.getByText("Sugerido para tu carrera.")).toBeDefined();
    await user.selectOptions(screen.getByLabelText("Carrera"), "3");
    expect(storeroom.value).toBe("1");
  });

  it("pide confirmar antes de enviar a un pañol distinto al de la carrera", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.selectOptions(screen.getByLabelText("Carrera"), "3");
    await user.selectOptions(screen.getByLabelText("Pañol a solicitar"), "2");
    expect(screen.getByText("Informática se atiende en el Pañol Temuco.")).toBeDefined();
    await user.type(screen.getByLabelText("Asignatura"), "Redes");
    await user.type(screen.getByLabelText("Hora inicio"), "08:30");
    await user.type(screen.getByLabelText("Hora término"), "10:00");
    await pickRoom(user, "Laboratorio 3");
    await user.click(screen.getByRole("button", { name: "Agregar Cable UTP" }));
    await user.click(screen.getByRole("button", { name: /enviar solicitud/i }));

    expect(await screen.findByText("¿Enviar a otro pañol?")).toBeDefined();
    expect(mutateAsync).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Enviar igual" }));
    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({ storeroom_id: 2 })),
    );
  });

  it("se puede quitar un insumo agregado", async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole("button", { name: "Agregar Cable UTP" }));
    expect(screen.getByLabelText("Cantidad de Cable UTP")).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Quitar Cable UTP" }));
    expect(screen.queryByLabelText("Cantidad de Cable UTP")).toBeNull();
  });

  it("muestra el 422 del backend junto a cada campo (stock del pañol y laboratorio)", async () => {
    const stock =
      'Stock insuficiente para "Cable UTP" en Pañol Temuco: se solicitaron 3 y hay 1 disponibles.';
    mutateAsync.mockRejectedValueOnce(
      new ApiRequestError(422, {
        message: stock,
        errors: {
          "items.0.quantity": [stock],
          location_id: ["El laboratorio no pertenece al pañol indicado."],
        },
      }),
    );
    const user = userEvent.setup();
    renderForm();

    await user.selectOptions(screen.getByLabelText("Carrera"), "3");
    await user.type(screen.getByLabelText("Asignatura"), "Redes");
    await user.type(screen.getByLabelText("Hora inicio"), "08:30");
    await user.type(screen.getByLabelText("Hora término"), "10:00");
    await pickRoom(user, "Laboratorio 3");
    await user.click(screen.getByRole("button", { name: "Agregar Cable UTP" }));
    await user.clear(screen.getByLabelText("Cantidad de Cable UTP"));
    await user.type(screen.getByLabelText("Cantidad de Cable UTP"), "3");
    await user.click(screen.getByRole("button", { name: /enviar solicitud/i }));

    expect(await screen.findByText(stock)).toBeDefined();
    expect(
      screen.getByText("El laboratorio no pertenece al pañol indicado."),
    ).toBeDefined();
    expect(screen.queryByText("Pantalla solicitudes")).toBeNull();
  });

  it("envía el vencimiento opcional y rechaza uno anterior a la actividad", async () => {
    const user = userEvent.setup();
    renderForm();
    const date = screen.getByLabelText(
      "Fecha de actividad",
    ) as HTMLInputElement;
    await user.clear(date);
    await user.type(date, "2999-11-12");
    const due = screen.getByLabelText("Devolución (opcional)");
    await user.type(due, "2999-11-10");
    await user.click(screen.getByRole("button", { name: /enviar solicitud/i }));

    expect(
      await screen.findByText(
        "El vencimiento no puede ser anterior a la fecha de la actividad.",
      ),
    ).toBeDefined();
    expect(mutateAsync).not.toHaveBeenCalled();
  });
});
