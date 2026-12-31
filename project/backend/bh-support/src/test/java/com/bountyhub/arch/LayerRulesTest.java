package com.bountyhub.arch;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.methods;

import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.lang.ArchRule;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.annotation.Transactional;

/**
 * ArchUnit 骨架规则（ARCHITECTURE §4；bh-support / BC ledger + reputation + notice，三 BC 一起校验）：
 * R1 domain 无框架依赖；R2 分层方向；R3 @Transactional 仅 application；R5 interfaces 不依赖 infrastructure/Mapper/PO。
 * R4（三 BC 间仅经 application.api）随业务代码落地时补充。
 */
class LayerRulesTest {

    private final ClassFileImporter importer = new ClassFileImporter().withImportOption(new ImportOption.DoNotIncludeTests());

    @Test
    void r1_domain_should_not_depend_on_frameworks() {
        ArchRule rule = noClasses()
                .that().resideInAnyPackage("..ledger.domain..", "..reputation.domain..", "..notice.domain..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "org.springframework..",
                        "com.baomidou..",
                        "com.fasterxml..",
                        "jakarta..",
                        "org.apache.ibatis..");
        rule.check(importer.importPackages("com.bountyhub.ledger", "com.bountyhub.reputation", "com.bountyhub.notice"));
    }

    @Test
    void r2_domain_should_not_depend_on_application_interfaces_infrastructure() {
        ArchRule rule = noClasses()
                .that().resideInAnyPackage("..ledger.domain..", "..reputation.domain..", "..notice.domain..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "..ledger.application..", "..ledger.interfaces..", "..ledger.infrastructure..",
                        "..reputation.application..", "..reputation.interfaces..", "..reputation.infrastructure..",
                        "..notice.application..", "..notice.interfaces..", "..notice.infrastructure..");
        rule.check(importer.importPackages("com.bountyhub.ledger", "com.bountyhub.reputation", "com.bountyhub.notice"));
    }

    @Test
    void r3_transactional_should_only_be_in_application() {
        ArchRule rule = methods()
                .that().areAnnotatedWith(Transactional.class)
                .should().beDeclaredInClassesThat().resideInAnyPackage(
                        "..ledger.application..", "..reputation.application..", "..notice.application..");
        rule.check(importer.importPackages("com.bountyhub.ledger", "com.bountyhub.reputation", "com.bountyhub.notice"));
    }

    @Test
    void r5_interfaces_should_not_depend_on_infrastructure_or_domain_repository() {
        ArchRule rule = noClasses()
                .that().resideInAnyPackage("..ledger.interfaces..", "..reputation.interfaces..", "..notice.interfaces..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "..ledger.infrastructure..", "..ledger.domain.repository..",
                        "..reputation.infrastructure..", "..reputation.domain.repository..",
                        "..notice.infrastructure..", "..notice.domain.repository..");
        rule.check(importer.importPackages("com.bountyhub.ledger", "com.bountyhub.reputation", "com.bountyhub.notice"));
    }
}
