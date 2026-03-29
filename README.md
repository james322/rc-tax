# Sales Tax Calculator

A Raycast extension for calculating US sales tax using the [zip.tax](https://www.zip.tax/) API.

## Features

- Look up sales tax rates by zip code
- Cache tax rates locally for 24 hours to reduce API calls
- Set a default zip code in preferences to skip entering it every time
- Set a custom tax rate in preferences to calculate tax without any API calls
- Copy the total, tax amount, or a full breakdown to the clipboard

## Setup

1. Get a free API key from [zip.tax](https://platform.zip.tax/sign-up)
2. Open the extension preferences in Raycast and enter your API key
3. Optionally set a default zip code or a custom tax rate

## Usage

1. Open Raycast and search for **Calculate Sales Tax**
2. Enter the purchase amount
3. Enter a zip code (or leave it blank if you've set a default)
4. Press Enter to calculate

The result shows the subtotal, tax rate, tax amount, total, and location details. Use the keyboard shortcuts to copy values to your clipboard.
