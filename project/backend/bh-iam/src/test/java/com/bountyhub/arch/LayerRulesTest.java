package com.bountyhub.arch;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.methods;

import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.lang.ArchRule;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.annotation.Transactional;

/**
 * ArchUnit 骨架规则（ARCHITECTURE §4；切片 1 代码量小，规则先就位，业务切片自动受约束）：
 * R1 domain 无框架依赖；R2 分层方向；R3 @Transactional 仅 application；R5 interfaces 不依赖 infrastructure/Mapper/PO。
 */
class LayerRulesTest {

    private final ClassFileImporter importer = new ClassFileImporter().withImportOption(new ImportOption.DoNotIncludeTests());

    @Test
    void r1_domain_should_not_depend_on_frameworks() {
        ArchRule rule = noClasses()
                .that().resideInAPackage("..iam.domain..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "org.springframework..",
                        "com.baomidou..",
                        "com.fasterxml..",
                        "jakarta..",
                        "org.apache.ibatis..");
        rule.check(importer.importPackages("com.bountyhub.iam"));
    }

    @Test
    void r2_domain_should_not_depend_on_application_interfaces_infrastructure() {
        ArchRule rule = noClasses()
                .that().resideInAPackage("..iam.domain..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "..iam.application..",
                        "..iam.interfaces..",
                        "..iam.infrastructure..");
        rule.check(importer.importPackages("com.bountyhub.iam"));
    }

    @Test
    void r3_transactional_should_only_be_in_application() {
        ArchRule rule = methods()
                .that().areAnnotatedWith(Transactional.class)
                .should().beDeclaredInClassesThat().resideInAPackage("..iam.application..");
        rule.check(importer.importPackages("com.bountyhub.iam"));
    }

    @Test
    void r5_interfaces_should_not_depend_on_infrastructure_or_domain_repository() {
        ArchRule rule = noClasses()
                .that().resideInAPackage("..iam.interfaces..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "..iam.infrastructure..",
                        "..iam.domain.repository..");
        rule.check(importer.importPackages("com.bountyhub.iam"));
    }
}
