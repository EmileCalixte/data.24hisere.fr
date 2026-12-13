import { Injectable } from "@nestjs/common";
import { Command, CommandRunner, InquirerService } from "nest-commander";
import { Gender } from "@live24hisere/core/types";
import { NODE_ENV_PRODUCTION } from "../../constants/env.constants";
import { FAKE_DATA_MAX_DUV_RUNNER_ID, FAKE_DATA_MIN_DUV_RUNNER_ID } from "../../constants/fakeData.constants";
import { RunnerService } from "../../services/database/entities/runner.service";
import { EnvService } from "../../services/env.service";
import { askConfirmation } from "../../utils/command-utils";

type CountryCode = "BEL" | "CHE" | "DEU" | "FRA" | "GBR" | "IRL" | "ITA" | "ROU" | "ZAF";

// `@faker-js/faker` is a devDependency - it's only ever meant to be used by
// this dev-only command, never shipped/loaded in production - so it's
// imported dynamically here rather than statically at the top of the file.
// A top-level `import type` would get flagged by this project's
// consistent-type-imports rule and auto-fixed to a regular value import -
// which the project's swc-based build (file-by-file, no type info) can't
// elide, so it would still end up required eagerly. The inline `import()`
// type query below avoids a top-level import declaration entirely.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
async function getCountryCodeToFaker(): Promise<Record<CountryCode, import("@faker-js/faker").Faker>> {
  const { fakerDE, fakerDE_CH, fakerEN_GB, fakerEN_IE, fakerEN_ZA, fakerFR, fakerIT, fakerNL_BE, fakerRO } =
    await import("@faker-js/faker");

  return {
    BEL: fakerNL_BE,
    CHE: fakerDE_CH,
    DEU: fakerDE,
    FRA: fakerFR,
    GBR: fakerEN_GB,
    IRL: fakerEN_IE,
    ITA: fakerIT,
    ROU: fakerRO,
    ZAF: fakerEN_ZA,
  };
}

const GENDER_TO_FAKER_SEX = {
  M: "male",
  F: "female",
} as const;

const COUNTRY_PROBABILITIES: Array<[number, CountryCode]> = [
  [0.01, "BEL"],
  [0.02, "GBR"],
  [0.03, "IRL"],
  [0.04, "ROU"],
  [0.05, "ZAF"],
  [0.065, "DEU"],
  [0.1, "CHE"],
  [0.15, "ITA"],
];

function getRandomCountryCode(): CountryCode {
  const random = Math.random();

  for (const [probability, countryCode] of COUNTRY_PROBABILITIES) {
    if (random < probability) {
      return countryCode;
    }
  }

  return "FRA";
}

function getRandomGender(): Gender {
  const random = Math.random();

  return random < 0.25 ? "F" : "M";
}

@Injectable()
@Command({
  name: "anonymize-runners",
  description: "Replaces the names, years of birth and genders of all runners with random data",
})
export class AnonymizeRunnersCommand extends CommandRunner {
  constructor(
    private readonly inquirerService: InquirerService,
    private readonly runnerService: RunnerService,
    private readonly envService: EnvService,
  ) {
    super();
  }

  async run(): Promise<void> {
    if (this.envService.get("NODE_ENV") === NODE_ENV_PRODUCTION) {
      console.error("This command is not allowed to run in production.");
      return;
    }

    if (
      !(await askConfirmation(
        this.inquirerService,
        "Warning: The data of ALL runners will be overwritten by random data. Do you want to continue?",
        { default: false },
      ))
    ) {
      return;
    }

    const runners = await this.runnerService.getAdminRunners();

    if (
      !(await askConfirmation(
        this.inquirerService,
        `Do you REALLY want to continue? Data of ${runners.length} runners WILL BE LOST!`,
        { default: false },
      ))
    ) {
      return;
    }

    const countryCodeToFaker = await getCountryCodeToFaker();

    for (const runner of runners) {
      const countryCode = getRandomCountryCode();
      const gender = getRandomGender();
      const sex = GENDER_TO_FAKER_SEX[gender];

      const faker = countryCodeToFaker[countryCode];

      const birthYear = faker.number.int({ min: 1940, max: 1997 }).toString();
      const firstname = faker.person.firstName(sex);
      const lastname = faker.person.lastName(sex);

      const duvRunnerId =
        runner.duvRunnerId !== null
          ? faker.number.int({ min: FAKE_DATA_MIN_DUV_RUNNER_ID, max: FAKE_DATA_MAX_DUV_RUNNER_ID }).toString()
          : null;

      const newRunner = await this.runnerService.updateRunner(runner.id, {
        countryCode,
        gender,
        birthYear,
        firstname,
        lastname,
        duvRunnerId,
      });

      console.log(
        `${runner.firstname} ${runner.lastname} (${runner.gender}) (${runner.countryCode}), ${runner.birthYear} => ${newRunner.firstname} ${newRunner.lastname} (${newRunner.gender}) (${newRunner.countryCode}), ${newRunner.birthYear}`,
      );
    }

    console.log("Done");
  }
}
