import { TAXES_2023, TAXES_2025, TAXES_2026, TaxYear, calculateReservistPoints } from "./enums";

export function calculateTax(income: number, credits?: number, reservistDays?: number) {
    const reservistPoints = reservistDays ? calculateReservistPoints(reservistDays) : 0;
    
    let taxInfo2023 = calculateTaxForBracket(TAXES_2023, income, credits);
    
    let taxInfo2025 = calculateTaxForBracket(TAXES_2025, income, credits);
    
    const totalCredits2026 = (credits || 0) + reservistPoints;
    let taxInfo2026 = calculateTaxForBracket(TAXES_2026, income, totalCredits2026);
    
    let tax2023 = Math.ceil(taxInfo2023.tax);
    let tax2025 = Math.ceil(taxInfo2025.tax);
    let tax2026 = Math.ceil(taxInfo2026.tax);
    
    return {
        monthlyTax2023: tax2023,
        annualTax2023: tax2023 * 12,
        monthlyTax2025: tax2025,
        annualTax2025: tax2025 * 12,
        monthlyTax2026: tax2026,
        annualTax2026: tax2026 * 12,
        monthlyDifference: tax2023 - tax2026,
        annualDifference: tax2023 * 12 - tax2026 * 12,
        actions: taxInfo2026.actions,
        reservistPoints,
        reservistDays: reservistDays || 0,
    };
}

export function parseNumber(number: number): string {
    return new Intl.NumberFormat("en-US").format(number) + " שקלים";
}

export function parseUpperLimit(number: number) {
    if (number < TAXES_2026.taxBrackets[0].upperLimit) {
        return "הראשונה";
    } else if (number < TAXES_2026.taxBrackets[1].upperLimit) {
        return "השנייה";
    } else if (number < TAXES_2026.taxBrackets[2].upperLimit) {
        return "השלישית";
    } else if (number < TAXES_2026.taxBrackets[3].upperLimit) {
        return "הרביעית";
    } else if (number < TAXES_2026.taxBrackets[4].upperLimit) {
        return "החמישית";
    } else if (number < TAXES_2026.taxBrackets[5].upperLimit) {
        return "השישית";
    }
    return "האחרונה";
}

function calculateTaxForBracket({ taxBrackets, creditsValue }: TaxYear, income: number, credits?: number) {
    let tax = 0;
    const actions: string[] = [];

    let previousLimit = 0;
    for (const { upperLimit, rate } of [...taxBrackets, { upperLimit: Infinity, rate: 0.5 }]) {
        const incomeInRange = Math.min(income, upperLimit) - previousLimit;
        tax += incomeInRange * rate;
        actions.push(`${incomeInRange} X ${rate} = ${Math.ceil(incomeInRange * rate)}`);
        if (income <= upperLimit) break;
        previousLimit = upperLimit;
    }

    if (credits && credits > 0) {
        actions.push(`${credits} X ${creditsValue} = ${Math.ceil(credits * creditsValue)} (נק' זיכוי)`,
            `${Math.ceil(tax)} - ${Math.ceil(credits * creditsValue)} = ${Math.ceil(tax - credits * creditsValue) > 0 ? Math.ceil(tax - credits * creditsValue) : 0}`);

        tax = tax - credits * creditsValue;

        if (tax < 0) {
            tax = 0;
        }
    }
    return { tax, actions };
}

export const google = {
    event: async ({ action, data }: { action: string, data: object }) => {
        if (typeof window !== 'undefined') {
            window.gtag?.('event', action, { ...data });
        }
    },
};
