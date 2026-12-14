# Pokédex dashboard

## Description
The dashboard lets a visitor browse Pokémon, types, moves, items and abilities from a single page, with search and carousels to page through them. Source: screenshot `design/mockup.png`. Covers the desktop layout in light theme.

## Out of scope
- Tablet and mobile layouts.
- The pages behind the Moves, Abilities, Items and Types sidebar entries (only the navigation to them is covered).
- Filter options (the "Filter" button's panel is specified separately).

## Open questions
1. What do the Pokémon, Types and list panels show while loading and when loading fails?
2. Are type cards clickable? If so, where do they go?

## Acceptance criteria

### AC-01 — Page regions are laid out like the design
```gherkin
Scenario: Page regions are laid out like the design
  Given I am on the Pokédex dashboard
  Then I see a sidebar on the left with the brand title and the main navigation
  And I see the "Search" field at the top of the main area
  And below it I see the "POKÉMON's" section
  And below that I see the "TYPES" section beside the "MOVES", "ITEMS" and "ABILITIES" panels
```

### AC-02 — Type badges are colored by type
```gherkin
Scenario: Type badges are colored by type
  Given I am on the Pokédex dashboard
  Then every type badge shows the type name as text
  And it uses that type's color everywhere it appears
```

### AC-03 — Sidebar shows the navigation entries in order
```gherkin
Scenario Outline: Sidebar shows the navigation entries in order
  Given I am on the Pokédex dashboard
  Then sidebar navigation entry <position> is "<label>"

  Examples:
    | position | label     |
    | 1        | POKÉMON   |
    | 2        | MOVES     |
    | 3        | ABILITIES |
    | 4        | ITEMS     |
    | 5        | TYPES     |
```

### AC-04 — Each Pokémon card shows the Pokémon's identity
```gherkin
Scenario: Each Pokémon card shows the Pokémon's identity
  Given I am on the Pokédex dashboard
  Then each Pokémon card shows the Pokémon's name, its number as "#" plus three digits, and its artwork
  And it shows one badge per Pokémon type
  And it shows a short description
  And under a "Weaknesses" label it shows one badge per weakness type
```

### AC-05 — The Pokémon carousel moves to the next page
```gherkin
Scenario: The Pokémon carousel moves to the next page
  Given I am on the Pokédex dashboard
  When I select the "Next Pokémon" button
  Then the "POKÉMON's" section shows the next 2 Pokémon cards
```

### AC-06 — Opening the Moves page from the sidebar
```gherkin
Scenario: Opening the Moves page from the sidebar
  Given I am on the Pokédex dashboard
  When I select "MOVES" in the sidebar
  Then I am on the "/moves" page
```

### AC-07 — The Pokémon carousel cannot go back from the first page
```gherkin
Scenario: The Pokémon carousel cannot go back from the first page
  Given I am on the Pokédex dashboard
  And the "POKÉMON's" section shows the first Pokémon cards
  Then the "Previous Pokémon" button is disabled
```

### AC-08 — Interactive elements are keyboard accessible
```gherkin
Scenario Outline: Interactive elements are keyboard accessible
  Given I am on the Pokédex dashboard
  When I move focus to the <control> with the Tab key
  Then it shows a visible focus indicator
  And it has an accessible name

  Examples:
    | control               |
    | "Search" field        |
    | "Next Pokémon" button |
    | "MOVES" sidebar entry |
```

### AC-09 — Pokémon artwork has a text alternative
```gherkin
Scenario: Pokémon artwork has a text alternative
  Given I am on the Pokédex dashboard
  Then each Pokémon image has alternative text with the Pokémon's name
```
