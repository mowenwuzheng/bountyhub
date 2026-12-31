package com.bountyhub.arch;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.methods;

import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.lang.ArchRule;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.annotation.Transactional;

/**
 * ArchUnit 骨架规则（ARCHITECTURE §4；bh-trade / BC delivery + dispute，双 BC 一起校验）：
 * R1 domain 无框架依赖；R2 分层方向；R3 @Transactional 仅 application；R5 interfaces 不依赖 infrastructure/Mapper/PO。
 * R4（delivery↔dispute 仅经 application.api）随业务代码落地时补充。
 */
class LayerRulesTest {

    private final ClassFileImporter importer = new ClassFileImporter().withImportOption(new ImportOption.DoNotIncludeTests());

    @Test
    void r1_domain_should_not_depend_on_frameworks() {
        ArchRule rule = noClasses()
                .that().resideInAnyPackage("..delivery.domain..", "..dispute.domain..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "org.springframework..",
                        "com.baomidou..",
                        "com.fasterxml..",
                        "jakarta..",
                        "org.apache.ibatis..");
        rule.check(importer.importPackages("com.bountyhub.delivery", "com.bountyhub.dispute"));
    }

    @Test
    void r2_domain_should_not_depend_on_application_interfaces_infrastructure() {
        ArchRule rule = noClasses()
                .that().resideInAnyPackage("..delivery.domain..", "..dispute.domain..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "..delivery.application..", "..delivery.interfaces..", "..delivery.infrastructure..",
                        "..dispute.application..", "..dispute.interfaces..", "..dispute.infrastructure..");
        rule.check(importer.importPackages("com.bountyhub.delivery", "com.bountyhub.dispute"));
    }

    @Test
    void r3_transactional_should_only_be_in_application() {
        ArchRule rule = methods()
                .that().areAnnotatedWith(Transactional.class)
                .should().beDeclaredInClassesThat().resideInAnyPackage("..delivery.application..", "..dispute.application..");
        rule.check(importer.importPackages("com.bountyhub.delivery", "com.bountyhub.dispute"));
    }

    @Test
    void r5_interfaces_should_not_depend_on_infrastructure_or_domain_repository() {
        ArchRule rule = noClasses()
                .that().resideInAnyPackage("..delivery.interfaces..", "..dispute.interfaces..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "..delivery.infrastructure..", "..delivery.domain.repository..",
                        "..dispute.infrastructure..", "..dispute.domain.repository..");
        rule.check(importer.importPackages("com.bountyhub.delivery", "com.bountyhub.dispute"));
    }
}
