-- Sprint 16: generic product-defined configuration scenarios and production operation foundations.
CREATE TABLE product_configuration_scenario (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES product(id) ON DELETE RESTRICT,
  code text NOT NULL, internal_name text NOT NULL, status text NOT NULL DEFAULT 'draft'
    CHECK(status IN ('draft','published','archived')),
  version integer NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  UNIQUE(product_id, code)
);
CREATE TABLE product_configuration_group (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_configuration_scenario_id uuid NOT NULL REFERENCES product_configuration_scenario(id) ON DELETE RESTRICT,
  code text NOT NULL, customer_title text NOT NULL, customer_description text,
  internal_description text, required boolean NOT NULL DEFAULT false,
  presentation_type text NOT NULL DEFAULT 'radio_cards'
    CHECK(presentation_type IN ('segmented_control','radio_cards','image_cards','checkbox_list','switch_list','select')),
  display_scope text NOT NULL DEFAULT 'whole_item'
    CHECK(display_scope IN ('whole_item','whole_bundle','each_component','left_component','right_component','selected_component')),
  help_media_asset_id uuid REFERENCES media_asset(id) ON DELETE RESTRICT,
  active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  UNIQUE(product_configuration_scenario_id, code), UNIQUE(product_configuration_scenario_id, sort_order)
);
ALTER TABLE product_option_assignment
  ADD COLUMN product_configuration_group_id uuid REFERENCES product_configuration_group(id) ON DELETE RESTRICT,
  ADD COLUMN customer_action_label text,
  ADD COLUMN customer_selected_label text,
  ADD COLUMN manager_summary_label text,
  ADD COLUMN production_instruction_label text,
  ADD COLUMN extension_class text NOT NULL DEFAULT 'product_preparation'
    CHECK(extension_class IN ('product_preparation','supply_addon')),
  ADD COLUMN configuration_scope text NOT NULL DEFAULT 'selected_component'
    CHECK(configuration_scope IN ('whole_item','whole_bundle','each_component','left_component','right_component','selected_component'));
ALTER TABLE product_option_assignment_choice
  ADD COLUMN customer_action_label text,
  ADD COLUMN customer_selected_label text,
  ADD COLUMN manager_summary_label text,
  ADD COLUMN production_instruction_label text;

CREATE TABLE configuration_template (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE, name text NOT NULL,
  description text, active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz
);
CREATE TABLE production_operation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE, internal_title text NOT NULL,
  instruction text, production_stage text NOT NULL,
  estimated_duration_minutes integer NOT NULL DEFAULT 0 CHECK(estimated_duration_minutes >= 0),
  required_permission_code text, instruction_media_asset_id uuid REFERENCES media_asset(id) ON DELETE RESTRICT,
  result_qc_guidance text, active boolean NOT NULL DEFAULT true, sort_priority integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz
);
CREATE TABLE product_production_operation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid NOT NULL REFERENCES product(id) ON DELETE RESTRICT,
  production_operation_id uuid NOT NULL REFERENCES production_operation(id) ON DELETE RESTRICT,
  applies_scope text NOT NULL DEFAULT 'whole_item'
    CHECK(applies_scope IN ('whole_item','whole_bundle','each_component','left_component','right_component','selected_component')),
  sort_order integer NOT NULL DEFAULT 0, active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  UNIQUE(product_id, production_operation_id, applies_scope)
);
CREATE TABLE product_option_choice_operation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_option_assignment_id uuid NOT NULL REFERENCES product_option_assignment(id) ON DELETE RESTRICT,
  product_option_choice_id uuid NOT NULL REFERENCES product_option_choice(id) ON DELETE RESTRICT,
  production_operation_id uuid NOT NULL REFERENCES production_operation(id) ON DELETE RESTRICT,
  applies_scope text NOT NULL DEFAULT 'selected_component'
    CHECK(applies_scope IN ('whole_item','whole_bundle','each_component','left_component','right_component','selected_component')),
  sort_order integer NOT NULL DEFAULT 0,
  depends_on_operation_id uuid REFERENCES production_operation(id) ON DELETE RESTRICT,
  irreversible_on_completion boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
  UNIQUE(product_option_assignment_id, product_option_choice_id, production_operation_id, applies_scope)
);
CREATE TABLE production_job_preview (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_configuration_id uuid REFERENCES product_configuration(id) ON DELETE RESTRICT,
  sellable_item_id uuid NOT NULL REFERENCES sellable_item(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'preview', operation_snapshot jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), locked_at timestamptz
);

CREATE INDEX product_configuration_group_scenario_idx ON product_configuration_group(product_configuration_scenario_id, sort_order);
CREATE INDEX product_option_assignment_group_idx ON product_option_assignment(product_configuration_group_id, sort_order);
CREATE INDEX product_option_choice_operation_assignment_idx ON product_option_choice_operation(product_option_assignment_id, sort_order);

-- Existing development configuration becomes a published, product-defined scenario.
INSERT INTO product_configuration_scenario(product_id, code, internal_name, status, version)
SELECT id, 'DEFAULT', 'LC100: базовая конфигурация', 'published', 1 FROM product WHERE slug = 'front-fender'
ON CONFLICT(product_id, code) DO UPDATE SET status = 'published', archived_at = NULL;
INSERT INTO product_configuration_group(product_configuration_scenario_id, code, customer_title, customer_description, presentation_type, display_scope, sort_order)
SELECT scenario.id, item.code, item.title, item.description, item.presentation_type, item.display_scope, item.sort_order
FROM product_configuration_scenario scenario
JOIN product p ON p.id = scenario.product_id
CROSS JOIN (VALUES
 ('EXECUTION','Исполнение',NULL,'segmented_control','whole_bundle',0),
 ('PREPARATION','Что подготовить?','Выберите только нужную подготовку для автомобиля.','switch_list','each_component',1),
 ('MOLDING_PREPARATION','Подготовить отверстия для установки молдинга?',NULL,'radio_cards','each_component',2)
) AS item(code,title,description,presentation_type,display_scope,sort_order)
WHERE p.slug = 'front-fender' AND scenario.code = 'DEFAULT'
ON CONFLICT(product_configuration_scenario_id, code) DO UPDATE SET customer_title = EXCLUDED.customer_title, customer_description = EXCLUDED.customer_description, presentation_type = EXCLUDED.presentation_type, display_scope = EXCLUDED.display_scope, archived_at = NULL;
UPDATE product_option_assignment assignment SET
  product_configuration_group_id = groups.id,
  customer_action_label = CASE option.code
    WHEN 'THICKNESS' THEN 'Выберите исполнение'
    WHEN 'MOLDING_TYPE' THEN 'Подготовить отверстия для установки молдинга?'
    WHEN 'MOUNTING_HOLES' THEN 'Сделать монтажные отверстия'
    WHEN 'ANTENNA_HOLE' THEN 'Сделать отверстие под установку антенны'
    WHEN 'SIDE_REPEATER_OPENING' THEN 'Сделать отверстие для установки повторителя поворота'
    WHEN 'MIRROR_EMBEDDED_MOUNTS' THEN 'Установить закладные под зеркало («рожок»)' END,
  customer_selected_label = CASE option.code
    WHEN 'THICKNESS' THEN 'Исполнение'
    WHEN 'MOLDING_TYPE' THEN 'Отверстия под молдинг'
    WHEN 'MOUNTING_HOLES' THEN 'Монтажные отверстия'
    WHEN 'ANTENNA_HOLE' THEN 'Отверстие под антенну'
    WHEN 'SIDE_REPEATER_OPENING' THEN 'Отверстие под повторитель'
    WHEN 'MIRROR_EMBEDDED_MOUNTS' THEN 'Закладные под зеркало' END,
  manager_summary_label = option.code, production_instruction_label = option.internal_production_name,
  configuration_scope = CASE option.code WHEN 'THICKNESS' THEN 'whole_bundle' WHEN 'ANTENNA_HOLE' THEN 'left_component' WHEN 'MIRROR_EMBEDDED_MOUNTS' THEN 'left_component' ELSE 'selected_component' END
FROM product_option option, product p, product_configuration_scenario scenario, product_configuration_group groups
WHERE assignment.product_option_id = option.id AND p.id = assignment.product_id
  AND scenario.product_id = p.id AND scenario.code = 'DEFAULT'
  AND groups.product_configuration_scenario_id = scenario.id
  AND groups.code = CASE WHEN option.code = 'THICKNESS' THEN 'EXECUTION' WHEN option.code = 'MOLDING_TYPE' THEN 'MOLDING_PREPARATION' ELSE 'PREPARATION' END
  AND p.slug = 'front-fender';

INSERT INTO production_operation(code, internal_title, production_stage, estimated_duration_minutes, sort_priority)
VALUES
 ('MOLD_RELEASE_GELCOAT','Подготовка матрицы и нанесение разделителя','release_and_gelcoat',0,10),
 ('GELCOAT','Нанесение гелькоута','release_and_gelcoat',0,20),
 ('FORMING','Формование','lamination',0,30),
 ('DEMOLD_CLEAN','Выемка изделия и очистка матрицы','demold_and_mold_cleaning',0,40),
 ('TRIMMING','Обрезка по отпечатанной разметке','trimming',0,50),
 ('QUALITY_CONTROL','Контроль','quality_control',0,70),
 ('PACKAGING','Упаковка','packaging',0,80),
 ('WAREHOUSE_OR_SHIPMENT','Склад или отправка','completion',0,90),
 ('CUT_OPENING','Вырезать отверстие по отпечатанной разметке','trimming',0,55),
 ('INSTALL_MIRROR_MOUNTS','Установить закладные под зеркало','trimming',0,56)
ON CONFLICT(code) DO UPDATE SET active = true, archived_at = NULL;
INSERT INTO product_production_operation(product_id, production_operation_id, applies_scope, sort_order)
SELECT p.id, operation.id, 'whole_bundle', operation.sort_priority FROM product p CROSS JOIN production_operation operation
WHERE p.slug = 'front-fender' AND operation.code IN ('MOLD_RELEASE_GELCOAT','GELCOAT','FORMING','DEMOLD_CLEAN','TRIMMING','QUALITY_CONTROL','PACKAGING','WAREHOUSE_OR_SHIPMENT')
ON CONFLICT DO NOTHING;
INSERT INTO product_option_choice_operation(product_option_assignment_id, product_option_choice_id, production_operation_id, applies_scope, sort_order, depends_on_operation_id, irreversible_on_completion)
SELECT assignment.id, choice.id, operation.id,
  CASE option.code WHEN 'THICKNESS' THEN 'whole_bundle' WHEN 'ANTENNA_HOLE' THEN 'left_component' WHEN 'MIRROR_EMBEDDED_MOUNTS' THEN 'left_component' ELSE 'selected_component' END,
  CASE option.code WHEN 'THICKNESS' THEN 31 ELSE 55 END,
  CASE WHEN option.code = 'MIRROR_EMBEDDED_MOUNTS' THEN (SELECT id FROM production_operation WHERE code = 'CUT_OPENING') END,
  option.code <> 'THICKNESS'
FROM product_option_assignment assignment
JOIN product_option option ON option.id = assignment.product_option_id
JOIN product_option_choice choice ON choice.product_option_id = option.id
JOIN product p ON p.id = assignment.product_id
JOIN production_operation operation ON operation.code = CASE WHEN option.code = 'THICKNESS' THEN 'FORMING' WHEN option.code = 'MIRROR_EMBEDDED_MOUNTS' THEN 'INSTALL_MIRROR_MOUNTS' ELSE 'CUT_OPENING' END
WHERE p.slug = 'front-fender' AND ((option.code = 'THICKNESS' AND choice.code = 'REINFORCED') OR (option.code IN ('MOUNTING_HOLES','ANTENNA_HOLE','SIDE_REPEATER_OPENING','MOLDING_TYPE','MIRROR_EMBEDDED_MOUNTS') AND choice.code <> 'NONE'))
ON CONFLICT DO NOTHING;
