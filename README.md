# Subscription Dashboard for an Optometry Marketing Agency

Cleans subscription data in n8n, stores it in Supabase and reports on it in Power BI.

**Flow:** CSV upload form > n8n cleaning > Supabase > Power BI

## Latest update (30 December 2026)
- **n8n:** cleans the programmes and subscriptions files. IDs now have at least 4 digits (SUB1 becomes SUB0001).
- **Supabase:** two tables, `Programmes` and `Subscriptions`, linked by programme ID (e.g. PRO1).
- **Power BI:** dashboard for income, active subscriptions, churn and programmes, with programme and year slicers.

## How the figures work
- **Active:** started, with no end date or an end date still to come.
- **Monthly churn:** subscriptions ended in the month / active at the start of the month.
- **Estimated monthly income:** active subscriptions x price (annual prices / 12). This is not money received.
- With no year selected, monthly charts show the latest year (2025).

## To update the data
1. Run the n8n workflow and upload both files.
2. Check the tables in Supabase.
3. Click Refresh in Power BI.

## Remember
- Prices for programmes 4 to 7 are examples.
- Never upload passwords or Supabase keys.
