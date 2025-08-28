/**
 * @jest-environment jsdom
 */
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import ProfileForm from "../profile-form";

describe("ProfileForm", () => {
  it("renderiza com dados iniciais", () => {
    render(<ProfileForm initial={{ nome: "Anderson", email: "teste@email.com" }} />);
    // Sem associação de label, use o valor exibido e o tipo do input
    expect(screen.getByDisplayValue("Anderson")).toBeInTheDocument();
    expect(screen.getByDisplayValue("teste@email.com")).toBeInTheDocument();
  });

  it("aplica máscara de CPF", () => {
    render(<ProfileForm initial={{}} />);
    // O CPF tem placeholder "000.000.000-00"
    const cpf = screen.getByPlaceholderText("000.000.000-00") as HTMLInputElement;
    fireEvent.change(cpf, { target: { value: "12345678901" } });
    expect(cpf).toHaveValue("123.456.789-01");
  });
});
