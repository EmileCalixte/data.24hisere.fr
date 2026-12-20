import { InquirerService } from "nest-commander";

export async function askConfirmation(
  inquirerService: InquirerService,
  message: string,
  options: { default?: boolean },
): Promise<boolean> {
  return (
    await inquirerService.inquirer.prompt<{ confirm: boolean }>({
      name: "confirm",
      type: "confirm",
      message,
      ...options,
    })
  ).confirm;
}
