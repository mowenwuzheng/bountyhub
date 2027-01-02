package com.bountyhub.shared.arch;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.lang.ArchRule;
import org.junit.jupiter.api.Test;

/**
 * R7（ARCHITECTURE §4）：shared 不依赖任何 BC 实现；只放技术能力，不放业务规则与业务 DTO。
 */
class SharedKernelRulesTest {

    private static final String[] BC_PACKAGES = {
        "com.bountyhub.iam..",
        "com.bountyhub.bounty..",
        "com.bountyhub.delivery..",
        "com.bountyhub.dispute..",
        "com.bountyhub.ledger..",
        "com.bountyhub.reputation..",
        "com.bountyhub.notice..",
        "com.bountyhub.gateway..",
    };

    @Test
    void shared_should_not_depend_on_any_bc() {
        ArchRule rule = noClasses()
                .that().resideInAPackage("com.bountyhub.shared..")
                .should().dependOnClassesThat().resideInAnyPackage(BC_PACKAGES);
        rule.check(new ClassFileImporter().importPackages("com.bountyhub.shared"));
    }

    @Test
    void shared_should_not_import_framework_beyond_allowed() {
        // shared 允许 Spring Web/Validation/Boot 与 slf4j；MyBatis 仅放行 event 包（基线 §2.2：Outbox PO/Mapper 在 bh-common.event）
        // 其余业务中间件（Redis/AMQP/Sentinel）仍全量禁止
        ArchRule rule = noClasses()
                .that().resideInAPackage("com.bountyhub.shared..")
                .and().resideOutsideOfPackage("com.bountyhub.shared.event..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "com.baomidou..",
                        "org.apache.ibatis..",
                        "org.springframework.data.redis..",
                        "org.springframework.amqp..",
                        "com.alibaba.csp..");
        rule.check(new ClassFileImporter()
                .withImportOption(new ImportOption.DoNotIncludeTests())
                .importPackages("com.bountyhub.shared"));
    }
}
