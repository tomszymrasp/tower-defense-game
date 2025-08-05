# Requirements Document

## Introduction

Medieval Tower Defense to webowa gra strategiczna w czasie rzeczywistym, w której gracz broni swojego zamku przed falami wrogów poprzez strategiczne umieszczanie wież obronnych. Gra osadzona jest w klimacie średniowiecznym z charakterystycznymi jednostkami, architekturą i mechanikami rozgrywki.

## Requirements

### Requirement 1

**User Story:** Jako gracz, chcę móc umieszczać różne typy wież obronnych na mapie, aby skutecznie bronić się przed nadchodzącymi wrogami.

#### Acceptance Criteria

1. WHEN gracz kliknie na dostępne pole na mapie THEN system SHALL wyświetlić menu wyboru dostępnych wież
2. WHEN gracz wybierze typ wieży i ma wystarczające zasoby THEN system SHALL umieścić wieżę na wybranym polu
3. IF gracz nie ma wystarczających zasobów THEN system SHALL wyświetlić komunikat o braku środków
4. WHEN wieża zostanie umieszczona THEN system SHALL odjąć odpowiednią ilość zasobów od gracza

### Requirement 2

**User Story:** Jako gracz, chcę walczyć z różnymi typami wrogów o różnych właściwościach, aby gra była wyzwaniem i wymagała strategii.

#### Acceptance Criteria

1. WHEN rozpocznie się nowa fala THEN system SHALL wygenerować wrogów zgodnie z definicją fali
2. WHEN wróg zostanie trafiony przez wieżę THEN system SHALL zmniejszyć jego punkty życia
3. WHEN punkty życia wroga spadną do zera THEN system SHALL usunąć wroga i przyznać graczowi nagrody
4. WHEN wróg dotrze do końca ścieżki THEN system SHALL zmniejszyć punkty życia gracza

### Requirement 3

**User Story:** Jako gracz, chcę zarządzać zasobami (złoto, drewno, kamień), aby móc budować i ulepszać wieże.

#### Acceptance Criteria

1. WHEN gra się rozpocznie THEN system SHALL przyznać graczowi początkowe zasoby
2. WHEN gracz pokona wroga THEN system SHALL przyznać odpowiednie nagrody w zasobach
3. WHEN gracz ukończy falę THEN system SHALL przyznać bonus za ukończenie fali
4. WHEN gracz spróbuje wykonać akcję wymagającą zasobów THEN system SHALL sprawdzić dostępność zasobów

### Requirement 4

**User Story:** Jako gracz, chcę móc ulepszać swoje wieże, aby zwiększyć ich skuteczność w późniejszych fazach gry.

#### Acceptance Criteria

1. WHEN gracz kliknie na istniejącą wieżę THEN system SHALL wyświetlić opcje ulepszenia
2. WHEN gracz wybierze ulepszenie i ma wystarczające zasoby THEN system SHALL ulepszyć wieżę
3. WHEN wieża zostanie ulepszona THEN system SHALL zwiększyć jej statystyki
4. IF wieża osiągnęła maksymalny poziom THEN system SHALL ukryć opcje dalszego ulepszania

### Requirement 5

**User Story:** Jako gracz, chcę przechodzić przez kolejne fale wrogów o rosnącej trudności, aby doświadczyć progresji w grze.

#### Acceptance Criteria

1. WHEN wszystkie wrogowie z aktualnej fali zostaną pokonani THEN system SHALL rozpocząć przygotowania do następnej fali
2. WHEN gracz będzie gotowy THEN system SHALL umożliwić rozpoczęcie następnej fali
3. WHEN rozpocznie się nowa fala THEN system SHALL zwiększyć trudność zgodnie z progresją
4. IF gracz straci wszystkie punkty życia THEN system SHALL zakończyć grę

### Requirement 6

**User Story:** Jako gracz, chcę widzieć intuicyjny interfejs użytkownika z informacjami o zasobach, życiu i aktualnej fali.

#### Acceptance Criteria

1. WHEN gra się rozpocznie THEN system SHALL wyświetlić HUD z aktualnymi statystykami gracza
2. WHEN stan gry się zmieni THEN system SHALL zaktualizować odpowiednie elementy interfejsu
3. WHEN gracz najedzie na wieżę THEN system SHALL wyświetlić jej statystyki
4. WHEN trwa fala THEN system SHALL wyświetlić postęp aktualnej fali

### Requirement 7

**User Story:** Jako gracz, chcę doświadczyć klimatu średniowiecznego poprzez odpowiednią grafikę, dźwięki i tematykę jednostek.

#### Acceptance Criteria

1. WHEN gra się załaduje THEN system SHALL wyświetlić grafikę w stylu średniowiecznym
2. WHEN wystąpią akcje w grze THEN system SHALL odtworzyć odpowiednie efekty dźwiękowe
3. WHEN gracz zobaczy jednostki THEN system SHALL prezentować je w średniowiecznym stylu
4. WHEN gracz zobaczy wieże THEN system SHALL prezentować je jako średniowieczne konstrukcje obronne

### Requirement 8

**User Story:** Jako gracz, chcę móc pauzować grę i wznawiać ją w dowolnym momencie, aby mieć kontrolę nad tempem rozgrywki.

#### Acceptance Criteria

1. WHEN gracz naciśnie przycisk pauzy THEN system SHALL zatrzymać wszystkie animacje i logikę gry
2. WHEN gra jest zapauzowana THEN system SHALL wyświetlić menu pauzy
3. WHEN gracz naciśnie przycisk wznowienia THEN system SHALL kontynuować grę od momentu pauzy
4. WHEN gra jest zapauzowana THEN system SHALL nadal umożliwiać planowanie strategii

### Requirement 9

**User Story:** Jako gracz, chcę widzieć ścieżki, którymi poruszają się wrogowie, aby móc strategicznie planować rozmieszczenie wież.

#### Acceptance Criteria

1. WHEN mapa się załaduje THEN system SHALL wyraźnie oznaczyć ścieżki dla wrogów
2. WHEN wrogowie się poruszają THEN system SHALL kierować ich wyznaczonymi ścieżkami
3. WHEN gracz planuje rozmieszczenie wież THEN system SHALL pokazać zasięg wież względem ścieżek
4. IF gracz spróbuje umieścić wieżę na ścieżce THEN system SHALL uniemożliwić tę akcję

### Requirement 10

**User Story:** Jako gracz, chcę otrzymywać informacje zwrotne o skuteczności moich wież, aby móc optymalizować strategię.

#### Acceptance Criteria

1. WHEN wieża zaatakuje wroga THEN system SHALL wyświetlić animację ataku i obrażenia
2. WHEN wieża nie ma celów w zasięgu THEN system SHALL wizualnie to oznaczyć
3. WHEN gracz wybierze wieżę THEN system SHALL wyświetlić jej statystyki i zasięg
4. WHEN fala się zakończy THEN system SHALL wyświetlić podsumowanie skuteczności