/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {
  /** Zip.Tax API Key - Your zip.tax API key from https://platform.zip.tax */
  "apiKey": string,
  /** Default Zip Code - Default zip code to use when calculating tax */
  "defaultZipCode"?: string,
  /** Default Tax Rate (%) - Custom tax rate to use instead of looking up by zip code (overrides zip code lookup) */
  "defaultTaxRate"?: string
}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `calculate-tax` command */
  export type CalculateTax = ExtensionPreferences & {}
  /** Preferences accessible in the `quick-tax` command */
  export type QuickTax = ExtensionPreferences & {}
}

declare namespace Arguments {
  /** Arguments passed to the `calculate-tax` command */
  export type CalculateTax = {}
  /** Arguments passed to the `quick-tax` command */
  export type QuickTax = {
  /** Amount */
  "amount": string
}
}

